const { test } = require("node:test");
const assert = require("node:assert/strict");
const Enum = require("./index.js");

test("exports", () => {
    assert.strictEqual(typeof Enum, "function");
    assert.strictEqual(Enum.default, Enum);
    assert.strictEqual(Enum.Enum, Enum);
});

test("array definition auto-increments", () => {
    const Color = Enum([ "Red", "Green", "Blue" ]);
    assert.deepStrictEqual(Color.values(), [ 0, 1, 2 ]);
    assert.deepStrictEqual(Color.names(), [ "Red", "Green", "Blue" ]);
    assert.strictEqual(Color.size, 3);
    assert.strictEqual(Color.Green.value, 1);
    assert.strictEqual(Color.Blue + 1, 3);
    assert.strictEqual(`${Color.Red}`, "Red");
});

test("object definition with explicit values and references", () => {
    const E = Enum({ A: 5, B: undefined, C: "A" });
    assert.deepStrictEqual(E.values(), [ 5, 6, 5 ]);
    assert.strictEqual(E.of(5), E.A);
    assert.strictEqual(E.of("B"), E.B);
    assert.strictEqual(E.of(99), undefined);
    assert.throws(() => E.from(99), RangeError);
});

test("members are frozen and not constructible", () => {
    const E = Enum([ "A" ]);
    assert.ok(Object.isFrozen(E));
    assert.ok(Object.isFrozen(E.A));
    assert.throws(() => new E("X", 1, false, { }), TypeError);
});

test("scoped enums have no implicit conversion", () => {
    const E = Enum([ "A" ], { scoped: true });
    assert.throws(() => E.A + 1, TypeError);
    assert.strictEqual(`${E.A}`, "A");
    assert.throws(() => E.inject({ }), TypeError);
});

test("inject", () => {
    const E = Enum([ "A", "B" ]);
    const obj = E.inject({ });
    assert.strictEqual(obj.B, E.B);
});

test("flags", () => {
    const P = Enum([ "R", "W", "X" ], { flags: true, type: "u8" });
    assert.deepStrictEqual(P.values(), [ 1, 2, 4 ]);
    const rw = P.or(P.R, P.W);
    assert.strictEqual(rw.value, 3);
    assert.strictEqual(rw.name, "R | W");
    assert.ok(rw.composite);
    assert.strictEqual(P.or(P.R, P.W), rw);
    assert.ok(rw.has(P.R));
    assert.ok(!rw.has(P.X));
    assert.strictEqual(P.and(rw, P.W), P.W);
    assert.strictEqual(P.xor(rw, P.W), P.R);
    assert.strictEqual(P.not(P.R).value, 6);
    assert.strictEqual(P.of(7).name, "R | W | X");
    assert.strictEqual(P.of(8), undefined);
});

test("non-flags enums reject bit operations", () => {
    const E = Enum([ "A" ]);
    assert.throws(() => E.or(E.A), TypeError);
    assert.throws(() => E.not(E.A), TypeError);
});

test("invalid definitions", () => {
    assert.throws(() => Enum(null), TypeError);
    assert.throws(() => Enum(1), TypeError);
    assert.throws(() => Enum([ "A" ], { name: "" }), TypeError);
    assert.throws(() => Enum([ "A" ], { type: "i64" }), RangeError);
    assert.throws(() => Enum([ "A", "A" ]), TypeError);
    assert.throws(() => Enum([ "size" ]), TypeError);
    assert.throws(() => Enum([ "" ]), TypeError);
    assert.throws(() => Enum({ A: 256 }, { type: "u8" }), RangeError);
    assert.throws(() => Enum({ A: -1 }, { flags: true }), RangeError);
    assert.throws(() => Enum({ A: 1.5 }), RangeError);
    assert.throws(() => Enum({ A: "Z" }), RangeError);
});

test("iteration and JSON", () => {
    const E = Enum([ "A", "B" ], { name: "Letter" });
    assert.deepStrictEqual(Array.from(E, (m) => m.name), [ "A", "B" ]);
    assert.strictEqual(JSON.stringify({ x: E.B }), '{"x":"B"}');
    assert.strictEqual(E.name, "Letter");
});
