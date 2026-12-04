import { type ChangeEvent, useEffect, useId, useRef, useState } from "react";
import {
	Field,
	FieldControl,
	FieldLabel,
	FieldMessage,
} from "#/components/ui/field";
import { Textarea } from "#/components/ui/textarea";
import {
	NEON_CARD_HEADING_CLASS,
	NEON_GHOST_BUTTON_CLASS,
	NeonCard,
} from "#/features/word-cloud/components/neon";
import { FLUSH_PENDING_SEARCH_EVENT } from "#/features/word-cloud/flushPendingSearch";
import {
	readTextCloudFile,
	TEXT_CLOUD_FILE_ACCEPT,
} from "#/features/word-cloud/readTextCloudFile";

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
	const [fileError, setFileError] = useState<string | null>(null);
	const [fileBusy, setFileBusy] = useState(false);
	const draftRef = useRef(value);
	const lastEmittedRef = useRef(value);
	const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const fileInputRef = useRef<HTMLInputElement>(null);
	const onValueChangeRef = useRef(onValueChange);
	const onBlurRef = useRef(onBlur);
	const fileInputId = useId();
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

	const applyLoadedText = (next: string) => {
		if (timeoutRef.current) {
			clearTimeout(timeoutRef.current);
			timeoutRef.current = null;
		}
		draftRef.current = next;
		setDraft(next);
		emitRef.current(next);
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

	const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[0];
		event.target.value = "";
		if (!file) return;

		setFileBusy(true);
		setFileError(null);
		const result = await readTextCloudFile(file);
		setFileBusy(false);

		if (!result.ok) {
			setFileError(result.error);
			return;
		}

		applyLoadedText(result.text);
	};

	return (
		<NeonCard>
			<Field id="wordcloud-input">
				<div className="mb-3 flex flex-wrap items-center justify-between gap-2">
					<FieldLabel className={`mb-0 ${NEON_CARD_HEADING_CLASS}`}>
						Source text
					</FieldLabel>
					<div className="flex items-center gap-2">
						<input
							ref={fileInputRef}
							id={fileInputId}
							type="file"
							accept={TEXT_CLOUD_FILE_ACCEPT}
							className="sr-only"
							aria-label="Load a text or Markdown file"
							onChange={handleFileChange}
						/>
						<button
							type="button"
							className={NEON_GHOST_BUTTON_CLASS}
							disabled={fileBusy}
							aria-controls={fileInputId}
							aria-label={
								fileBusy ? "Loading text file" : "Load a text or Markdown file"
							}
							onClick={() => fileInputRef.current?.click()}
						>
							{fileBusy ? "Loading file…" : "Load file"}
						</button>
					</div>
				</div>
				<div className="ui-field flex gap-2 rounded-2xl border border-tint/14 bg-tint/[0.045] p-3 font-mono transition-[border-color,box-shadow] focus-within:border-neon-lime/60 focus-within:shadow-glow-lime">
					<span aria-hidden className="text-sm leading-relaxed text-neon-lime">
						&gt;
					</span>
					<FieldControl invalid={Boolean(fileError)}>
						<Textarea
							value={draft}
							onChange={(event) => {
								const next = event.target.value;
								draftRef.current = next;
								setDraft(next);
								setFileError(null);
								scheduleEmit(next);
							}}
							onBlur={(event) => {
								emitRef.current(event.target.value);
								onBlurRef.current?.(event.target.value);
							}}
							placeholder="Paste text, notes, a transcript, or lyrics — or load a .txt / .md file"
							rows={10}
							className="min-h-0 flex-1 resize-y rounded-none border-0 bg-transparent p-0 focus-visible:border-0 focus-visible:shadow-none focus-visible:ring-0"
						/>
					</FieldControl>
				</div>
				{fileError ? <FieldMessage>{fileError}</FieldMessage> : null}
			</Field>
		</NeonCard>
	);
}
