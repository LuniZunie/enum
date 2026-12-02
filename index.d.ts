declare function Enum<K extends string>(def: readonly K[], opts?: Enum.Options): Enum.Class<K>;
declare function Enum<D extends Record<string, number | string>>(def: D, opts?: Enum.Options): Enum.Class<Extract<keyof D, string>>;

type Fn = typeof Enum;

declare namespace Enum {
    type Type = "i8" | "u8" | "i16" | "u16" | "i32" | "u32";

    interface Options {
        name?: string;
        type?: Type;
        scoped?: boolean;
        flags?: boolean;
    }

    interface Member<K extends string = string> {
        readonly name: K;
        readonly value: number;
        readonly composite: boolean;
        has(x: Member | string | number): boolean;
        toString(): string;
        toJSON(): string;
        [Symbol.toPrimitive](hint: string): string | number;
    }

    type Class<K extends string = string> = {
        readonly size: number;
        readonly type: Type;
        readonly scoped: boolean;
        readonly flags: boolean;
        members(): Member<K>[];
        names(): K[];
        values(): number[];
        of(x: Member | string | number): Member<K> | undefined;
        from(x: Member | string | number): Member<K>;
        has(x: Member | string | number): boolean;
        or(...xs: (Member | string | number)[]): Member<K> | undefined;
        and(...xs: (Member | string | number)[]): Member<K> | undefined;
        xor(...xs: (Member | string | number)[]): Member<K> | undefined;
        not(x: Member | string | number): Member<K> | undefined;
        inject<T extends object = typeof globalThis>(obj?: T): T & { readonly [P in K]: Member<P> };
        [Symbol.iterator](): IterableIterator<Member<K>>;
    } & { readonly [P in K]: Member<P> };

    const Enum: Fn;
}

export = Enum;
