import { Modal, SuggestModal, finishRenderMath, loadMathJax, renderMath, type App } from 'obsidian';
import { expand, formatIssue, sampleCall, type MacroDef, type Preamble } from './preamble';
import { mathError } from './math';

export interface LibraryChoice {
	/** Library name; empty = the macro file. */
	name: string;
	label: string;
	path: string;
}

export class LibrarySuggestModal extends SuggestModal<LibraryChoice> {
	constructor(
		app: App,
		private readonly choices: LibraryChoice[],
		placeholder: string,
		private readonly onPick: (c: LibraryChoice) => void,
	) {
		super(app);
		this.setPlaceholder(placeholder);
	}

	getSuggestions(query: string): LibraryChoice[] {
		const q = query.trim().toLowerCase();
		return this.choices.filter((c) => c.label.toLowerCase().includes(q) || c.path.toLowerCase().includes(q));
	}

	renderSuggestion(c: LibraryChoice, el: HTMLElement): void {
		el.createDiv({ text: c.label });
		el.createEl('small', { text: c.path === '' ? 'No file selected' : c.path, cls: 'stp-muted' });
	}

	onChooseSuggestion(c: LibraryChoice): void {
		this.onPick(c);
	}
}

/** Quick picker to insert a macro from the active preamble into the current Markdown editor. */
export class MacroInsertModal extends SuggestModal<MacroDef> {
	constructor(
		app: App,
		private readonly defs: readonly MacroDef[],
		private readonly onPick: (def: MacroDef) => void,
	) {
		super(app);
		this.setPlaceholder('Search macros by command or body');
	}

	getSuggestions(query: string): MacroDef[] {
		const q = query.trim().toLowerCase();
		if (q === '') return [...this.defs];
		const byName = this.defs.filter((d) => `\\${d.name}`.toLowerCase().includes(q));
		const byBody = this.defs.filter((d) => !`\\${d.name}`.toLowerCase().includes(q) && d.body.toLowerCase().includes(q));
		return [...byName, ...byBody];
	}

	renderSuggestion(d: MacroDef, el: HTMLElement): void {
		const title = el.createDiv({ text: `\\${d.name}` });
		title.createEl('small', { text: ` ${d.args} arg${d.args === 1 ? '' : 's'}`, cls: 'stp-muted' });
		const preview = d.body.length > 80 ? `${d.body.slice(0, 80)}...` : d.body;
		el.createEl('small', { text: preview, cls: 'stp-muted' });
	}

	onChooseSuggestion(d: MacroDef): void {
		this.onPick(d);
	}
}

export interface LibraryPreviewOptions {
	/** When true, start with the "Errors only" filter enabled. */
	errorsOnly?: boolean;
}

interface PreviewRow {
	el: HTMLTableRowElement;
	searchText: string;
	hasError: boolean;
}

/**
 * Pro: the definitions of a library, a sample of each and the errors. The plugin expands each sample itself
 * and gives only the result to the engine, so the preview adds no definition to the engine.
 */
export class LibraryPreviewModal extends Modal {
	/** Rows that show a math error, for the tests. */
	sampleErrors = 0;
	private closed = false;
	private keydownHandler: ((ev: KeyboardEvent) => void) | null = null;

	constructor(
		app: App,
		private readonly choice: LibraryChoice,
		private readonly preamble: Preamble | null,
		private readonly options: LibraryPreviewOptions = {},
	) {
		super(app);
	}

	onOpen(): void {
		this.closed = false;
		void this.draw();
	}

	private detachKeydown(): void {
		if (this.keydownHandler) {
			this.contentEl.removeEventListener('keydown', this.keydownHandler);
			this.keydownHandler = null;
		}
	}

	private async draw(): Promise<void> {
		const { contentEl } = this;
		this.detachKeydown();
		this.sampleErrors = 0;
		contentEl.empty();
		contentEl.addClass('stp-preview');
		contentEl.dataset.state = 'loading';
		this.setTitle(`Preview: ${this.choice.label}`);
		contentEl.createEl('p', { text: this.choice.path === '' ? 'No file is selected for this library.' : this.choice.path, cls: 'stp-muted' });
		const p = this.preamble;
		if (!p) {
			contentEl.createEl('p', { text: 'The file does not exist or is not a .md, .tex or .sty file.', cls: 'stp-error', attr: { role: 'alert' } });
			contentEl.dataset.state = 'done';
			return;
		}
		const summary = contentEl.createEl('p', { cls: 'stp-summary', attr: { role: 'status', 'aria-live': 'polite' } });
		if (p.blocked.length > 0) {
			summary.setText(`Rejected: the file has ${p.blocked.length} package command${p.blocked.length === 1 ? '' : 's'}. Reload loads nothing from it.`);
			this.issueList(p.blocked.map(formatIssue));
			contentEl.dataset.state = 'done';
			return;
		}
		const errorList = this.issueList(p.errors.map(formatIssue));
		if (p.defs.length === 0) {
			summary.setText(`0 definitions, ${p.errors.length} error${p.errors.length === 1 ? '' : 's'}.`);
			contentEl.createEl('p', { text: 'No macro definitions found in this file.', cls: 'stp-muted' });
			errorList.toggleClass('stp-hidden', p.errors.length === 0);
			contentEl.dataset.state = 'done';
			return;
		}
		let errorsOnly = Boolean(this.options.errorsOnly);
		const filterBar = contentEl.createDiv({ cls: 'stp-filter-bar' });
		const filterInput = filterBar.createEl('input', {
			cls: 'stp-filter-input',
			attr: {
				type: 'search',
				placeholder: 'Filter by command or line...',
				'aria-label': 'Filter macro definitions',
			},
		});
		const errorsToggle = filterBar.createEl('button', {
			text: 'Errors only',
			cls: 'stp-filter-toggle',
			attr: {
				type: 'button',
				'aria-pressed': String(errorsOnly),
			},
		});
		const emptyFilter = contentEl.createEl('p', {
			text: 'No matching macro definitions.',
			cls: 'stp-muted stp-hidden',
			attr: { role: 'status', 'aria-live': 'polite' },
		});
		const table = contentEl.createEl('table', { cls: 'stp-table', attr: { 'aria-label': `Macro definitions for ${this.choice.label}` } });
		const head = table.createEl('thead').createEl('tr');
		for (const h of ['Line', 'Command', 'Sample', 'Result']) head.createEl('th', { text: h, attr: { scope: 'col' } });
		const body = table.createEl('tbody');
		try {
			await loadMathJax();
		} catch (e) {
			if (this.closed) return;
			const msg = e instanceof Error ? e.message : String(e);
			summary.setText('MathJax failed to load for this preview.');
			contentEl.createEl('p', { text: `Unable to load MathJax: ${msg}`, cls: 'stp-error', attr: { role: 'alert' } });
			filterBar.addClass('stp-hidden');
			table.addClass('stp-hidden');
			contentEl.dataset.state = 'done';
			return;
		}
		if (this.closed) return;
		const rows: PreviewRow[] = [];
		for (const d of p.defs) {
			const row = body.createEl('tr');
			row.createEl('td', { text: String(d.line) });
			row.createEl('td', { text: `\\${d.name}` }).createEl('small', { text: ` ${d.args} arg${d.args === 1 ? '' : 's'}`, cls: 'stp-muted' });
			const call = sampleCall(d);
			row.createEl('td').createEl('code', { text: call });
			const cell = row.createEl('td');
			const x = expand(call, p.defs);
			let message = x.error;
			if (message === null) {
				try {
					const el = renderMath(x.text, false);
					message = mathError(el);
					if (message === null) cell.appendChild(el);
				} catch (e) {
					message = e instanceof Error ? e.message : String(e);
				}
			}
			const hasError = message !== null;
			if (message !== null) {
				this.sampleErrors++;
				cell.createSpan({ text: message, cls: 'stp-error' });
				errorList.createEl('li', { text: `line ${d.line}: \\${d.name}: ${message}` });
			}
			rows.push({
				el: row,
				searchText: `${d.line} \\${d.name} ${d.name} ${call}`.toLowerCase(),
				hasError,
			});
		}
		try {
			await finishRenderMath();
		} catch {
			// Best-effort flush; individual row results are already rendered above.
		}
		if (this.closed) return;
		const total = p.errors.length + this.sampleErrors;
		const applyFilter = () => {
			const q = filterInput.value.trim().toLowerCase();
			let visible = 0;
			for (const r of rows) {
				const matchesText = q === '' || r.searchText.includes(q);
				const matchesErrors = !errorsOnly || r.hasError;
				const show = matchesText && matchesErrors;
				r.el.toggleClass('stp-hidden', !show);
				if (show) visible++;
			}
			errorsToggle.setAttr('aria-pressed', String(errorsOnly));
			table.toggleClass('stp-hidden', visible === 0);
			emptyFilter.toggleClass('stp-hidden', visible > 0);
			const isFiltered = q !== '' || errorsOnly;
			const errorPart = `${total} error${total === 1 ? '' : 's'}`;
			if (isFiltered) {
				summary.setText(`Showing ${visible} of ${p.defs.length} definition${p.defs.length === 1 ? '' : 's'}, ${errorPart}.`);
			} else {
				summary.setText(`${p.defs.length} definition${p.defs.length === 1 ? '' : 's'}, ${errorPart}.`);
			}
		};
		filterInput.addEventListener('input', applyFilter);
		filterInput.addEventListener('keydown', (ev: KeyboardEvent) => {
			if (ev.key === 'Escape' && filterInput.value !== '') {
				ev.preventDefault();
				ev.stopPropagation();
				filterInput.value = '';
				applyFilter();
			}
		});
		errorsToggle.addEventListener('click', () => {
			errorsOnly = !errorsOnly;
			applyFilter();
		});
		this.keydownHandler = (ev: KeyboardEvent) => {
			if (ev.key === '/' && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
				const target = ev.target as HTMLElement | null;
				if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
				ev.preventDefault();
				filterInput.focus();
			}
		};
		contentEl.addEventListener('keydown', this.keydownHandler);
		applyFilter();
		errorList.toggleClass('stp-hidden', total === 0);
		contentEl.dataset.state = 'done';
	}

	private issueList(lines: string[]): HTMLUListElement {
		const ul = this.contentEl.createEl('ul', { cls: 'stp-errors', attr: { 'aria-label': 'Preview errors' } });
		for (const l of lines) ul.createEl('li', { text: l });
		ul.toggleClass('stp-hidden', lines.length === 0);
		return ul;
	}

	onClose(): void {
		this.closed = true;
		this.detachKeydown();
		this.contentEl.empty();
	}
}
