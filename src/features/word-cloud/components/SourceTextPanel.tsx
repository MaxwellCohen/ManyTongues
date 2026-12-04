import { useEffect, useRef, useState } from "react";
import { Field, FieldControl, FieldLabel } from "#/components/ui/field";
import { Textarea } from "#/components/ui/textarea";
import {
	NEON_CARD_HEADING_CLASS,
	NeonCard,
} from "#/features/word-cloud/components/neon";

/** Pause before writing the draft into the shareable URL and the cloud. */
export const SOURCE_TEXT_DEBOUNCE_MS = 300;

export default function SourceTextPanel({
	value,
	onValueChange,
	onBlur,
}: {
	value: string;
	onValueChange: (value: string) => void;
	onBlur?: (value: string) => void;
}) {
	const [draft, setDraft] = useState(value);
	const lastEmittedRef = useRef(value);
	const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const onValueChangeRef = useRef(onValueChange);
	const onBlurRef = useRef(onBlur);
	onValueChangeRef.current = onValueChange;
	onBlurRef.current = onBlur;

	useEffect(() => {
		return () => {
			if (timeoutRef.current) clearTimeout(timeoutRef.current);
		};
	}, []);

	useEffect(() => {
		if (value === lastEmittedRef.current) return;
		if (timeoutRef.current) {
			clearTimeout(timeoutRef.current);
			timeoutRef.current = null;
		}
		lastEmittedRef.current = value;
		setDraft(value);
	}, [value]);

	const emit = (next: string) => {
		if (timeoutRef.current) {
			clearTimeout(timeoutRef.current);
			timeoutRef.current = null;
		}
		if (next === lastEmittedRef.current) return;
		lastEmittedRef.current = next;
		onValueChangeRef.current(next);
	};

	const scheduleEmit = (next: string) => {
		if (timeoutRef.current) clearTimeout(timeoutRef.current);
		timeoutRef.current = setTimeout(() => {
			timeoutRef.current = null;
			emit(next);
		}, SOURCE_TEXT_DEBOUNCE_MS);
	};

	return (
		<NeonCard>
			<Field id="wordcloud-input">
				<FieldLabel className={`mb-3 ${NEON_CARD_HEADING_CLASS}`}>
					Source text
				</FieldLabel>
				<div className="ui-field flex gap-2 rounded-2xl border border-tint/14 bg-tint/[0.045] p-3 font-mono transition-[border-color,box-shadow] focus-within:border-neon-lime/60 focus-within:shadow-glow-lime">
					<span aria-hidden className="text-sm leading-relaxed text-neon-lime">
						&gt;
					</span>
					<FieldControl>
						<Textarea
							value={draft}
							onChange={(event) => {
								const next = event.target.value;
								setDraft(next);
								scheduleEmit(next);
							}}
							onBlur={(event) => {
								emit(event.target.value);
								onBlurRef.current?.(event.target.value);
							}}
							placeholder="Paste text, notes, a transcript, or lyrics..."
							rows={10}
							className="min-h-0 flex-1 resize-y rounded-none border-0 bg-transparent p-0 focus-visible:border-0 focus-visible:shadow-none focus-visible:ring-0"
						/>
					</FieldControl>
				</div>
			</Field>
		</NeonCard>
	);
}
