import {prolog} from "../dist/index.js"
import {EditorState} from "@codemirror/state"
import {ensureSyntaxTree} from "@codemirror/language"
import {CompletionContext} from "@codemirror/autocomplete"
import assert from "assert"

// `|` marks the cursor. The parse is finished first, because `EditorState.create` only
// parses for a short time and a test under load could otherwise see half a tree.
function complete(text, explicit = false) {
  const pos = text.indexOf("|")
  const doc = text.slice(0, pos) + text.slice(pos + 1)
  let state = EditorState.create({doc, selection: {anchor: pos}, extensions: [prolog()]})
  ensureSyntaxTree(state, doc.length, 5000)
  state = state.update({}).state
  const [source] = state.languageDataAt("autocomplete", pos)
  return source(new CompletionContext(state, pos, explicit))
}

const labels = result => (result ? result.options.map(o => o.detail ? `${o.label}${o.detail}` : o.label) : [])
const has = (result, label) => labels(result).includes(label)

const program = `
count(List, N) :- length(List, N).
greeting --> [hello], name.
name --> [world].
add(X, Y, Z) :- Z is X + Y.
fact(a).
fact(b).
`

describe("completion", () => {
  it("offers built-in and library predicates with their arity", () => {
    const result = complete("x :- atom_len|")
    assert.ok(has(result, "atom_length/2"))
    assert.ok(has(complete("x :- memb|"), "member/2"))
    assert.ok(has(complete("x :- mapl|"), "maplist/3"))
    assert.ok(has(complete("x :- X is 7 mo|"), "mod"))
  })

  it("offers each predicate defined in the file once per arity", () => {
    const result = complete(program + "main :- c|")
    assert.ok(has(result, "count/2"))
    assert.ok(has(result, "add/3"))
    // The clause's own predicate is offered too, for recursive calls.
    assert.ok(has(result, "main/0"))
    assert.strictEqual(labels(result).filter(l => l == "fact/1").length, 1)
  })

  it("marks DCG nonterminals with //", () => {
    const result = complete(program + "main --> g|")
    assert.ok(has(result, "greeting//0"))
    assert.ok(has(result, "name//0"))
  })

  it("offers the variables of the current clause only", () => {
    const result = complete(program + "sum(Xs, Total) :- foldl(plus, Xs, 0, T|")
    assert.deepStrictEqual(labels(result).sort(), ["Total", "Xs"])
    assert.ok(!has(complete("a(First) :- b(First).\nc(Second) :- d(S|"), "First"))
  })

  it("offers clause snippets where a clause starts", () => {
    const result = complete("foo.\n|", true)
    assert.ok(has(result, "rule" + "Head :- Body."))
    assert.ok(has(result, "dcg" + "Head --> Body."))
    assert.ok(has(result, "fact" + "name(args)."))
    assert.ok(!has(result, "if( -> ; )"))
  })

  it("offers goal snippets inside a clause", () => {
    const result = complete("foo(X) :- f|")
    assert.ok(has(result, "findall" + "snippet"))
    assert.ok(has(result, "format" + "snippet"))
    assert.ok(has(complete("foo(X) :- i|"), "if( -> ; )"))
    assert.ok(!has(result, "rule" + "Head :- Body."))
  })

  it("inserts if-then-else in SWI-Prolog's layout", () => {
    const option = complete("foo(X) :- i|").options.find(o => o.label == "if" && o.detail == "( -> ; )")
    let state = EditorState.create({doc: "foo(X) :- i", selection: {anchor: 11}, extensions: [prolog()]})
    let view = {state, dispatch(tr) { this.state = tr.state }}
    option.apply(view, option, 10, 11)
    assert.strictEqual(view.state.doc.toString(), "foo(X) :- (   Condition\n->  Then\n;   Else\n)")
  })

  it("offers nothing in comments, strings or quoted atoms", () => {
    assert.strictEqual(complete("% atom_len|"), null)
    assert.strictEqual(complete("/* atom_len| */"), null)
    assert.strictEqual(complete('x :- X = "atom_len|".'), null)
    assert.strictEqual(complete("x :- X = 'atom_len|'."), null)
  })
})
