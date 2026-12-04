import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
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

	it("toggles exclude when a word button is activated", () => {
		const onToggleExclude = vi.fn();
		const { container } = render(
			<WordFrequencyList
				words={[
					{ text: "cloud", value: 5 },
					{ text: "noise", value: 2, excluded: true },
				]}
				onToggleExclude={onToggleExclude}
			/>,
		);

		const cloudButton = Array.from(container.querySelectorAll("button")).find(
			(button) => button.getAttribute("aria-label")?.includes("cloud"),
		);
		fireEvent.click(cloudButton!);
		expect(onToggleExclude).toHaveBeenCalledWith("cloud");

		const noiseButton = Array.from(container.querySelectorAll("button")).find(
			(button) => button.getAttribute("aria-pressed") === "true",
		);
		expect(noiseButton?.className).toMatch(/line-through/);
	});

	it("uses phrase labels when counting multi-word tokens", () => {
		const { container } = render(
			<WordFrequencyList
				words={[{ text: "word cloud", value: 3 }]}
				itemLabel="phrase"
				itemLabelPlural="phrases"
			/>,
		);
		expect(container.textContent).toContain("Phrase");
		expect(container.querySelector("caption")?.textContent).toMatch(
			/1 phrase/i,
		);
	});
});
