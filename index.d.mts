export type EnumType = "i8" | "u8" | "i16" | "u16" | "i32" | "u32";

export interface EnumOptions {
    name?: string;
    type?: EnumType;
    scoped?: boolean;
    flags?: boolean;
}

export interface EnumMember<K extends string = string> {
    readonly name: K;
    readonly value: number;
    readonly composite: boolean;
    has(x: EnumMember | string | number): boolean;
    toString(): string;
    toJSON(): string;
    [Symbol.toPrimitive](hint: string): string | number;
}

export type EnumClass<K extends string = string> = {
    readonly size: number;
    readonly type: EnumType;
    readonly scoped: boolean;
    readonly flags: boolean;
    members(): EnumMember<K>[];
    names(): K[];
    values(): number[];
    of(x: EnumMember | string | number): EnumMember<K> | undefined;
    from(x: EnumMember | string | number): EnumMember<K>;
    has(x: EnumMember | string | number): boolean;
    or(...xs: (EnumMember | string | number)[]): EnumMember<K> | undefined;
    and(...xs: (EnumMember | string | number)[]): EnumMember<K> | undefined;
    xor(...xs: (EnumMember | string | number)[]): EnumMember<K> | undefined;
    not(x: EnumMember | string | number): EnumMember<K> | undefined;
    inject<T extends object = typeof globalThis>(obj?: T): T & { readonly [P in K]: EnumMember<P> };
    [Symbol.iterator](): IterableIterator<EnumMember<K>>;
} & { readonly [P in K]: EnumMember<P> };

export function Enum<K extends string>(def: readonly K[], opts?: EnumOptions): EnumClass<K>;
export function Enum<D extends Record<string, number | string>>(def: D, opts?: EnumOptions): EnumClass<Extract<keyof D, string>>;

export default Enum;
