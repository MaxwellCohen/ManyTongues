import { useEffect, useRef, useState } from "react";
import { NEON_GHOST_BUTTON_CLASS } from "#/features/word-cloud/components/neon";
import { flushPendingSearch } from "#/features/word-cloud/flushPendingSearch";
import { copyTextToClipboard } from "#/lib/copyText";

const COPIED_RESET_MS = 2000;

export default function CopyPageLinkButton({
	getUrl = () => window.location.href,
	copiedLabel,
}: {
	/** Override for tests; defaults to the current page URL. */
	getUrl?: () => string;
	/**
	 * Confirmation text after a successful copy. Use this when the URL omits
	 * local-only payload (e.g. long Text Cloud drafts) so the user knows.
	 */
	copiedLabel?: string;
} = {}) {
	const [copied, setCopied] = useState(false);
	const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const confirmation = copiedLabel ?? "Link copied";

	useEffect(() => {
		return () => {
			if (timeoutRef.current) clearTimeout(timeoutRef.current);
		};
	}, []);

	const handleClick = async () => {
		// Debounced fields (source text) sync into the URL before we read it.
		flushPendingSearch();
		await Promise.resolve();
		const ok = await copyTextToClipboard(getUrl());
		if (!ok) return;
		setCopied(true);
		if (timeoutRef.current) clearTimeout(timeoutRef.current);
		timeoutRef.current = setTimeout(() => {
			timeoutRef.current = null;
			setCopied(false);
		}, COPIED_RESET_MS);
	};

	return (
		<button
			type="button"
			onClick={handleClick}
			className={NEON_GHOST_BUTTON_CLASS}
			aria-live="polite"
			aria-label={
				copied ? confirmation : "Copy shareable page link"
			}
		>
			{copied ? confirmation : "Copy link"}
		</button>
	);
}
