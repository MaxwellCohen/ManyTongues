import {
	type DetailsHTMLAttributes,
	type SyntheticEvent,
	useState,
} from "react";
import { ChevronDownIcon } from "#/components/icons";
import { cn } from "#/lib/cn";

export default function Accordion({
	title,
	defaultOpen = false,
	children,
	className,
	onToggle,
	...props
}: DetailsHTMLAttributes<HTMLDetailsElement> & {
	title: React.ReactNode;
	defaultOpen?: boolean;
}) {
	const [open, setOpen] = useState(defaultOpen);

	const handleToggle = (event: SyntheticEvent<HTMLDetailsElement>) => {
		setOpen(event.currentTarget.open);
		onToggle?.(event);
	};

	return (
		<details
			{...props}
			className={cn(
				"group overflow-hidden rounded-2xl border border-line bg-tint/[0.03] transition-[border-color,box-shadow] duration-150 open:border-neon-violet/40",
				className,
			)}
			open={open}
			onToggle={handleToggle}
		>
			<summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 font-display text-xs font-extrabold tracking-[0.1em] text-muted-ink uppercase hover:bg-tint/[0.04] hover:text-sea-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-neon-cyan [&::-webkit-details-marker]:hidden">
				<span>{title}</span>
				<ChevronDownIcon className="h-4 w-4 shrink-0 text-neon-cyan transition-transform group-open:rotate-180" />
			</summary>
			<div className="border-t border-dashed border-tint/10 px-4 py-3">
				{children}
			</div>
		</details>
	);
}
