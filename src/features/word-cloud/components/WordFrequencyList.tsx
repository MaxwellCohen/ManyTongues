type WordFrequency = {
	text: string;
	value: number;
	excluded?: boolean;
};

export default function WordFrequencyList({
	words,
	hasSourceText = false,
	itemLabel = "word",
	itemLabelPlural = "words",
	onToggleExclude,
}: {
	words: WordFrequency[];
	/** True when source text exists but filters removed every word. */
	hasSourceText?: boolean;
	/** Singular label for each frequency row (word vs phrase). */
	itemLabel?: string;
	/** Plural label used in captions and empty states. */
	itemLabelPlural?: string;
	/** When set, each word becomes a toggle for the custom exclude list. */
	onToggleExclude?: (word: string) => void;
}) {
	const heading =
		itemLabel.charAt(0).toUpperCase() + itemLabel.slice(1);

	if (words.length === 0) {
		return (
			<p className="rounded-xl border border-dashed border-tint/12 px-4 py-5 text-center font-mono text-xs leading-relaxed text-muted-ink">
				{hasSourceText
					? `No ${itemLabelPlural} match the current filters. Loosen the filters to see frequencies.`
					: `Add source text to see ${itemLabel} frequencies for the cloud.`}
			</p>
		);
	}

	return (
		<div className="max-h-64 overflow-y-auto overscroll-contain pr-1">
			<table className="w-full border-collapse font-mono text-xs">
				<caption className="sr-only">
					{words.length}{" "}
					{words.length === 1 ? itemLabel : itemLabelPlural} by frequency.
					{onToggleExclude
						? ` Activate a row to exclude or restore that ${itemLabel} in the cloud.`
						: ""}
				</caption>
				<thead>
					<tr className="text-left text-muted-ink">
						<th
							scope="col"
							className="sticky top-0 bg-panel py-1.5 font-medium"
						>
							{heading}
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
					{words.map((word) => {
						const excluded = Boolean(word.excluded);
						const label = excluded
							? `Restore “${word.text}” in the cloud`
							: `Exclude “${word.text}” from the cloud`;

						return (
							<tr
								key={word.text}
								className="border-b border-dashed border-tint/[0.08] last:border-b-0"
							>
								<td className="max-w-0 py-1.5">
									{onToggleExclude ? (
										<button
											type="button"
											onClick={() => onToggleExclude(word.text)}
											aria-pressed={excluded}
											aria-label={label}
											title={label}
											className={`block w-full truncate rounded-md px-1 py-0.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-cyan ${
												excluded
													? "text-muted-ink line-through hover:bg-neon-cyan/10 hover:text-neon-cyan"
													: "text-sea-ink hover:bg-neon-pink/10 hover:text-neon-pink"
											}`}
										>
											{word.text}
										</button>
									) : (
										<span
											className="block truncate text-sea-ink"
											title={word.text}
										>
											{word.text}
										</span>
									)}
								</td>
								<td className="py-1.5 text-right tabular-nums text-muted-ink">
									{word.value}
								</td>
							</tr>
						);
					})}
				</tbody>
			</table>
		</div>
	);
}
