type WordFrequency = { text: string; value: number };

export default function WordFrequencyList({
	words,
	hasSourceText = false,
}: {
	words: WordFrequency[];
	/** True when source text exists but filters removed every word. */
	hasSourceText?: boolean;
}) {
	if (words.length === 0) {
		return (
			<p className="rounded-xl border border-dashed border-tint/12 px-4 py-5 text-center font-mono text-xs leading-relaxed text-muted-ink">
				{hasSourceText
					? "No words match the current filters. Loosen the filters to see frequencies."
					: "Add source text to see word frequencies for the cloud."}
			</p>
		);
	}

	return (
		<div className="max-h-64 overflow-y-auto overscroll-contain pr-1">
			<table className="w-full border-collapse font-mono text-xs">
				<caption className="sr-only">
					{words.length} {words.length === 1 ? "word" : "words"} currently drawn
					in the cloud, sorted by frequency
				</caption>
				<thead>
					<tr className="text-left text-muted-ink">
						<th
							scope="col"
							className="sticky top-0 bg-panel py-1.5 font-medium"
						>
							Word
						</th>
						<th
							scope="col"
							className="sticky top-0 bg-panel py-1.5 text-right font-medium"
						>
							Count
						</th>
					</tr>
				</thead>
				<tbody>
					{words.map((word) => (
						<tr
							key={word.text}
							className="border-b border-dashed border-tint/[0.08] last:border-b-0"
						>
							<td
								className="max-w-0 truncate py-1.5 text-sea-ink"
								title={word.text}
							>
								{word.text}
							</td>
							<td className="py-1.5 text-right tabular-nums text-muted-ink">
								{word.value}
							</td>
						</tr>
					))}
				</tbody>
			</table>
		</div>
	);
}
