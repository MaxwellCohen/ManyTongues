import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import WordFrequencyList from "./WordFrequencyList";

describe("WordFrequencyList", () => {
	it("shows an empty hint when there are no words", () => {
		const { container } = render(<WordFrequencyList words={[]} />);
		expect(container.textContent).toContain("Add source text");
	});

	it("explains when filters removed every word", () => {
		const { container } = render(
			<WordFrequencyList words={[]} hasSourceText />,
		);
		expect(container.textContent).toMatch(/current filters/i);
	});

	it("lists words with their counts in a table", () => {
		const { container } = render(
			<WordFrequencyList
				words={[
					{ text: "cloud", value: 5 },
					{ text: "word", value: 2 },
				]}
			/>,
		);
		expect(container.querySelector("table")).toBeTruthy();
		expect(container.textContent).toContain("cloud");
		expect(container.textContent).toContain("5");
		expect(container.textContent).toContain("word");
		expect(container.textContent).toContain("2");
		expect(container.querySelector("caption")?.textContent).toMatch(/2 words/i);
	});
});
