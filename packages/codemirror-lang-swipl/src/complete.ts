import {syntaxTree} from "@codemirror/language"
import {Completion, CompletionContext, CompletionResult, snippetCompletion} from "@codemirror/autocomplete"
import type {Text} from "@codemirror/state"
import type {SyntaxNode} from "@lezer/common"
import {builtins, operators} from "./tables"
import {library} from "./library"

const clauses = new Set(["Directive", "Rule", "Fact"])
const dontComplete = new Set([
  "LineComment", "BlockComment", "QuotedAtom", "String", "BackquoteString", "QuasiQuotation", "Number",
])

/// Snippets for whole clauses, offered where a new clause starts.
export const clauseSnippets: readonly Completion[] = [
  snippetCompletion("${name}(${Args}) :-\n\t${body}.", {label: "rule", detail: "Head :- Body.", type: "keyword"}),
  snippetCompletion("${name}(${args}).", {label: "fact", detail: "name(args).", type: "keyword"}),
  snippetCompletion("${name} -->\n\t${body}.", {label: "dcg", detail: "Head --> Body.", type: "keyword"}),
  snippetCompletion(":- use_module(library(${lists})).", {label: "use_module", detail: "directive", type: "keyword"}),
  snippetCompletion(":- initialization(${main}).", {label: "initialization", detail: "directive", type: "keyword"}),
]

/// Snippets for goals, offered inside a clause.
export const goalSnippets: readonly Completion[] = [
  snippetCompletion("(   ${Condition}\n->  ${Then}\n;   ${Else}\n)", {label: "if", detail: "( -> ; )", type: "keyword"}),
  snippetCompletion("(   ${Condition}\n->  ${Then}\n)", {label: "if", detail: "( -> )", type: "keyword"}),
  snippetCompletion("findall(${Template}, ${Goal}, ${List})", {label: "findall", detail: "snippet", type: "keyword"}),
  snippetCompletion("forall(${Condition}, ${Action})", {label: "forall", detail: "snippet", type: "keyword"}),
  snippetCompletion("format(\"${~w~n}\", [${Args}])", {label: "format", detail: "snippet", type: "keyword"}),
  snippetCompletion("maplist(${Goal}, ${List})", {label: "maplist", detail: "snippet", type: "keyword"}),
  snippetCompletion("catch(${Goal}, ${Error}, ${Recovery})", {label: "catch", detail: "snippet", type: "keyword"}),
]

// Built-ins with symbol names (`=..`, `\+`) and internal ones (`$...`, `<meta-call>`) are
// left out: completion starts on a word.
const word = /^[a-z][A-Za-z0-9_]*$/

function predicateOptions(): Completion[] {
  const seen = new Set<string>(), options: Completion[] = []
  const add = (label: string, arity: number, info?: string) => {
    const key = `${label}/${arity}`
    if (!word.test(label) || seen.has(key)) return
    seen.add(key)
    options.push({label, detail: `/${arity}`, type: "function", ...(info ? {info} : {})})
  }
  for (const [name, arity] of builtins) add(name, arity)
  for (const [lib, name, arities] of library) for (const arity of arities) add(name, arity, `library(${lib})`)
  for (const name of operators) if (!seen.has(`${name}/2`)) options.push({label: name, type: "keyword"})
  return options
}

/// The built-in and library predicates, with their arity in `detail`, and the
/// alphanumeric operators such as `is` and `mod`.
export const globalOptions: readonly Completion[] = predicateOptions()

// Arguments are the items between the top-level commas of an ArgList.
function arity(argList: SyntaxNode | null) {
  if (!argList || argList.name != "ArgList") return 0
  let count = 0, empty = true
  for (let child = argList.firstChild; child; child = child.nextSibling) {
    if (child.name == ",") count++
    else if (child.name != "CallOpen" && child.name != ")") empty = false
  }
  return empty && count == 0 ? 0 : count + 1
}

// Every predicate and DCG nonterminal defined in the file, as `name/N` or `name//N`.
function definedPredicates(doc: Text, top: SyntaxNode, skip: number): Completion[] {
  const seen = new Set<string>(), options: Completion[] = []
  for (let clause = top.firstChild; clause; clause = clause.nextSibling) {
    const head = clause.getChild("HeadFunctor")
    if (!head || head.from == skip) continue
    const neck = clause.getChild("Neck")
    const dcg = neck != null && doc.sliceString(neck.from, neck.to) == "-->"
    const label = doc.sliceString(head.from, head.to)
    const detail = `${dcg ? "//" : "/"}${arity(head.nextSibling)}`
    if (seen.has(label + detail)) continue
    seen.add(label + detail)
    options.push({label, detail, type: "function", boost: 1})
  }
  return options
}

// Every named variable in the clause. A variable is local to its clause in Prolog.
function clauseVariables(doc: Text, clause: SyntaxNode, skip: number): Completion[] {
  const seen = new Set<string>(), options: Completion[] = []
  clause.cursor().iterate(node => {
    if (node.name != "Variable" || node.from == skip) return
    const name = doc.sliceString(node.from, node.to)
    if (!seen.has(name)) { seen.add(name); options.push({label: name, type: "variable", boost: 2}) }
  })
  return options
}

/// Completion for SWI-Prolog. A word that starts with an uppercase letter or `_` gets the
/// variables of the current clause. Any other word gets the predicates defined in the
/// file, the built-ins and snippets: clause snippets where a clause starts, and goal
/// snippets inside one. Nothing is offered in comments, strings or quoted atoms.
export function prologCompletion(context: CompletionContext): CompletionResult | null {
  const tree = syntaxTree(context.state)
  const inner = tree.resolveInner(context.pos, -1)
  for (let node: SyntaxNode | null = inner; node; node = node.parent)
    if (dontComplete.has(node.name)) return null

  const match = context.matchBefore(/[\p{L}_][\p{L}\p{N}_]*/u)
  if (!match && !context.explicit) return null
  const from = match ? match.from : context.pos
  // `0'c` is a character code, and `f(` after a word starts its arguments.
  if (from > 0 && /[0-9']/.test(context.state.sliceDoc(from - 1, from))) return null

  let clause: SyntaxNode | null = inner
  while (clause && !clauses.has(clause.name)) clause = clause.parent
  const doc = context.state.doc
  const text = match ? match.text : ""
  const variablesOnly = /^[\p{Lu}\p{Lt}_]/u.test(text)
  const variables = clause ? clauseVariables(doc, clause, from) : []
  if (variablesOnly) return variables.length ? {from, options: variables, validFor: /^[\p{L}\p{N}_]*$/u} : null

  const ended = clause?.lastChild?.name == "End" && clause.lastChild.to <= from
  const atClauseStart = !clause || ended || clause.from == from
  const options = [
    ...definedPredicates(doc, tree.topNode, from),
    ...(atClauseStart ? clauseSnippets : [...goalSnippets, ...globalOptions]),
    ...(context.explicit && !atClauseStart ? variables : []),
  ]
  return {from, options, validFor: /^[\p{L}\p{N}_]*$/u}
}
