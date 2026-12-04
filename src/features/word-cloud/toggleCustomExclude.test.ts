import { describe, expect, it } from "vitest";
import {
	isWordCustomExcluded,
	toggleCustomExclude,
} from "./toggleCustomExclude";

describe("toggleCustomExclude", () => {
	it("adds a normalized word", () => {
		expect(toggleCustomExclude([], "Hello")).toEqual(["hello"]);
	});

	it("removes an existing word", () => {
		expect(toggleCustomExclude(["hello", "world"], "HELLO")).toEqual(["world"]);
	});

	it("ignores empty tokens", () => {
		expect(toggleCustomExclude(["keep"], "---")).toEqual(["keep"]);
	});
});

describe("isWordCustomExcluded", () => {
	it("matches after normalization", () => {
		expect(isWordCustomExcluded(["don't"], "Don’t")).toBe(true);
		expect(isWordCustomExcluded(["cloud"], "word")).toBe(false);
	});
});
