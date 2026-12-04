type WordFrequency = { text: string; value: number };

export default function WordFrequencyList({
	words,
}: {
	words: WordFrequency[];
}) {
	if (words.length === 0) {
		return (
			<p className="rounded-xl border border-dashed border-tint/12 px-4 py-5 text-center font-mono text-xs leading-relaxed text-muted-ink">
				Add source text to see word frequencies for the cloud.
			</p>
		);
	}

	return (
		<ul className="max-h-64 space-y-1 overflow-y-auto pr-1 font-mono text-xs">
			{words.map((word) => (
				<li
					key={word.text}
					className="flex items-baseline justify-between gap-3 border-b border-dashed border-tint/[0.08] py-1.5 last:border-b-0"
				>
					<span className="min-w-0 truncate text-sea-ink" title={word.text}>
						{word.text}
					</span>
					<span className="shrink-0 tabular-nums text-muted-ink">
						{word.value}
					</span>
				</li>
			))}
		</ul>
	);
}
