import { useEffect, useRef, useState } from "react";
import { Field, FieldControl, FieldLabel } from "#/components/ui/field";
import { Textarea } from "#/components/ui/textarea";
import {
	NEON_CARD_HEADING_CLASS,
	NeonCard,
} from "#/features/word-cloud/components/neon";
import { FLUSH_PENDING_SEARCH_EVENT } from "#/features/word-cloud/flushPendingSearch";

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
	const draftRef = useRef(value);
	const lastEmittedRef = useRef(value);
	const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const onValueChangeRef = useRef(onValueChange);
	const onBlurRef = useRef(onBlur);
	onValueChangeRef.current = onValueChange;
	onBlurRef.current = onBlur;
	draftRef.current = draft;

	const emitRef = useRef((next: string) => {
		if (timeoutRef.current) {
			clearTimeout(timeoutRef.current);
			timeoutRef.current = null;
		}
		if (next === lastEmittedRef.current) return;
		lastEmittedRef.current = next;
		onValueChangeRef.current(next);
	});

	const scheduleEmit = (next: string) => {
		if (timeoutRef.current) clearTimeout(timeoutRef.current);
		timeoutRef.current = setTimeout(() => {
			timeoutRef.current = null;
			emitRef.current(next);
		}, SOURCE_TEXT_DEBOUNCE_MS);
	};

	useEffect(() => {
		const flush = () => {
			emitRef.current(draftRef.current);
		};
		window.addEventListener(FLUSH_PENDING_SEARCH_EVENT, flush);
		return () => {
			window.removeEventListener(FLUSH_PENDING_SEARCH_EVENT, flush);
			// Commit any pending keystrokes before the field unmounts so navigation
			// and copy-link do not lose the last few hundred milliseconds of typing.
			if (timeoutRef.current) {
				clearTimeout(timeoutRef.current);
				timeoutRef.current = null;
			}
			const pending = draftRef.current;
			if (pending !== lastEmittedRef.current) {
				lastEmittedRef.current = pending;
				onValueChangeRef.current(pending);
			}
		};
	}, []);

	useEffect(() => {
		if (value === lastEmittedRef.current) return;
		if (timeoutRef.current) {
			clearTimeout(timeoutRef.current);
			timeoutRef.current = null;
		}
		lastEmittedRef.current = value;
		draftRef.current = value;
		setDraft(value);
	}, [value]);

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
								draftRef.current = next;
								setDraft(next);
								scheduleEmit(next);
							}}
							onBlur={(event) => {
								emitRef.current(event.target.value);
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
