"use strict";

const Enum = (function (def, opts) {
    if (def === null || typeof def !== "object") throw new TypeError("Enum definition must be an object or an array");
    const { name = "Enum", type = "i32", scoped = false, flags = false } = opts ?? { };
    const { ranges, ops, reserved } = this;
    if (typeof name !== "string" || !name) throw new TypeError("Enum name must be a non-empty string");
    if (!Object.hasOwn(ranges, type)) throw new RangeError(`Unknown underlying type "${type}"`);
    const [ lo, hi ] = ranges[type];
    const entries = Array.isArray(def) ? def.map((k) => [ k, undefined ]) : Object.entries(def);
    const byName = new Map(), byValue = new Map(), composites = new Map(), list = [ ], key = { };
    let mask = 0;

    const E = ({ [name]: class {
        #name; #value; #composite;

        constructor (k, v, c, t) {
            if (t !== key) throw new TypeError(`${name} cannot be instantiated`);
            this.#name = k;
            this.#value = v;
            this.#composite = c;
            Object.freeze(this);
        }

        get name () { return this.#name; }
        get value () { return this.#value; }
        get composite () { return this.#composite; }

        has (x) {
            const a = need(x).value;
            return a ? ((this.#value & a) >>> 0) === a : !this.#value;
        }

        toString () { return this.#name; }
        toJSON () { return this.#name; }

        [Symbol.toPrimitive] (hint) {
            if (hint === "string") return this.#name;
            if (scoped) throw new TypeError(`Scoped enum ${name} has no implicit conversion, use .value`);
            return this.#value;
        }

        [Symbol.for("nodejs.util.inspect.custom")] () { return `${name}::${this.#name}(${this.#value})`; }

        static get size () { return list.length; }
        static get type () { return type; }
        static get scoped () { return scoped; }
        static get flags () { return flags; }

        static members () { return list.slice(); }
        static names () { return Array.from(list, (m) => m.name); }
        static values () { return Array.from(list, (m) => m.value); }
        static of (x) { return find(x); }
        static from (x) { return need(x); }
        static has (x) { return !!find(x); }
        static or (...xs) { return fold(ops.or, xs); }
        static and (...xs) { return fold(ops.and, xs); }
        static xor (...xs) { return fold(ops.xor, xs); }

        static not (x) {
            if (!flags) throw new TypeError(`${name} is not a flags enum`);
            return find((~need(x).value & mask) >>> 0);
        }

        static inject (obj = globalThis) {
            if (scoped) throw new TypeError(`${name} is a scoped enum`);
            for (let i = 0, n = list.length; i < n; i++)
                Object.defineProperty(obj, list[i].name, { value: list[i], enumerable: true, configurable: true });
            return obj;
        }

        static *[Symbol.iterator] () { yield* list; }
    } })[name];

    const compose = (function (x) {
        let ret = composites.get(x), rem = x;
        if (ret) return ret;
        const parts = [ ];
        for (let i = 0, n = list.length; i < n && rem; i++) {
            const v = list[i].value;
            if (v && ((v & rem) >>> 0) === v) {
                parts.push(list[i].name);
                rem = (rem & ~v) >>> 0;
            }
        }
        if (rem) parts.push(`0x${rem.toString(16)}`);
        ret = new E(parts.length ? parts.join(" | ") : "0", x, true, key);
        composites.set(x, ret);

        return ret;
    });

    const find = (function (x) {
        if (x instanceof E) return x;
        if (typeof x === "string") return byName.get(x);
        if (typeof x !== "number") return undefined;

        return byValue.get(x) ?? (flags && Number.isInteger(x) && x >= 0 && x <= hi && !(x & ~mask) ? compose(x) : undefined);
    });

    const need = (function (x) {
        const ret = find(x);
        if (ret) return ret;
        throw new RangeError(`${String(x)} is not a valid ${name}`);
    });

    const fold = (function (f, xs) {
        if (!flags) throw new TypeError(`${name} is not a flags enum`);
        let ret = 0;
        for (let i = 0, n = xs.length; i < n; i++) ret = i ? f(ret, need(xs[i]).value) : need(xs[i]).value;

        return find(ret);
    });

    let prev = -1;
    for (let i = 0, n = entries.length; i < n; i++) {
        const [ k, raw ] = entries[i];
        if (typeof k !== "string" || !k) throw new TypeError("Enumerator names must be non-empty strings");
        if (reserved.has(k) || byName.has(k)) throw new TypeError(`Reserved or duplicate enumerator "${k}"`);
        let v = raw;
        if (v === undefined) v = flags ? (prev > 0 ? 2 ** (32 - globalThis.Math.clz32(prev)) : 1) : prev + 1;
        else if (typeof v === "string") {
            const ref = byName.get(v);
            if (!ref) throw new RangeError(`${name}.${k} references unknown enumerator "${v}"`);
            v = ref.value;
        }
        if (!Number.isInteger(v) || v < lo || v > hi || (flags && v < 0)) throw new RangeError(`${name}.${k} = ${String(v)} is not valid for ${type}`);
        const m = new E(k, v, false, key);
        list.push(m);
        byName.set(k, m);
        if (!byValue.has(v)) byValue.set(v, m);
        Object.defineProperty(E, k, { value: m, enumerable: true });
        prev = v;
        mask = (mask | v) >>> 0;
    }

    Object.freeze(list);
    Object.freeze(E.prototype);

    return Object.freeze(E);
}).bind({
    ranges: { i8: [ -128, 127 ], u8: [ 0, 255 ], i16: [ -32_768, 32_767 ], u16: [ 0, 65_535 ], i32: [ -2_147_483_648, 2_147_483_647 ], u32: [ 0, 4_294_967_295 ] },
    ops: { or: (a, b) => (a | b) >>> 0, and: (a, b) => (a & b) >>> 0, xor: (a, b) => (a ^ b) >>> 0 },
    reserved: new Set([ "prototype", "size", "type", "scoped", "flags", "members", "names", "values", "of", "from", "has", "or", "and", "xor", "not", "inject" ])
});

module.exports = Enum;
Object.defineProperties(Enum, {
    __esModule: { value: true },
    default: { value: Enum, enumerable: true },
    Enum: { value: Enum, enumerable: true }
});