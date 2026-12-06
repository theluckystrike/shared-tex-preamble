import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from 'obsidian-test-mocks/obsidian';
import SharedTexPreamblePlugin, { AUTO_RELOAD_DEBOUNCE_MS } from '../src/main';
import { dedupeMacros, macroInsertSnippet, parsePreamble, type MacroDef } from '../src/preamble';
import { MacroInsertModal } from '../src/preview';
import { DEFAULT_SETTINGS, normalizeSettings } from '../src/settings';
import { resetPro } from '../src/pro';
import manifest from '../manifest.json';

afterEach(() => {
	vi.useRealTimers();
	resetPro();
});

async function makePlugin(files: Record<string, string>, settings: Partial<typeof DEFAULT_SETTINGS> = {}) {
	const app = App.createConfigured__({ files });
	const plugin = new SharedTexPreamblePlugin(app as never, manifest as never);
	await plugin.loadSettings();
	plugin.settings = normalizeSettings({ ...plugin.settings, ...settings });
	return { app, plugin };
}

describe('macroInsertSnippet', () => {
	it('returns bare command for 0-arg macros and math operators', () => {
		const r: MacroDef = { name: 'R', kind: 'newcommand', args: 0, optional: null, body: '\\mathbb{R}', source: '\\newcommand{\\R}{\\mathbb{R}}', line: 1 };
		expect(macroInsertSnippet(r)).toEqual({ text: '\\R', cursorOffset: 2 });

		const tr: MacroDef = { name: 'tr', kind: 'DeclareMathOperator', args: 0, optional: null, body: 'tr', source: '\\DeclareMathOperator{\\tr}{tr}', line: 2 };
		expect(macroInsertSnippet(tr)).toEqual({ text: '\\tr', cursorOffset: 3 });
	});

	it('adds empty brace placeholders and puts cursor inside the first argument', () => {
		const norm: MacroDef = { name: 'norm', kind: 'newcommand', args: 1, optional: null, body: '\\left\\|#1\\right\\|', source: '\\newcommand{\\norm}[1]{\\left\\|#1\\right\\|}', line: 1 };
		expect(macroInsertSnippet(norm)).toEqual({ text: '\\norm{}', cursorOffset: 6 });

		const inner: MacroDef = { name: 'inner', kind: 'newcommand', args: 2, optional: null, body: '\\langle #1, #2 \\rangle', source: '\\newcommand{\\inner}[2]{\\langle #1, #2 \\rangle}', line: 2 };
		expect(macroInsertSnippet(inner)).toEqual({ text: '\\inner{}{}', cursorOffset: 7 });
	});

	it('skips optional first argument when building required placeholders', () => {
		const avg: MacroDef = { name: 'avg', kind: 'newcommand', args: 2, optional: 'N', body: '\\frac{1}{#1}\\sum #2', source: '\\newcommand{\\avg}[2][N]{\\frac{1}{#1}\\sum #2}', line: 1 };
		expect(macroInsertSnippet(avg)).toEqual({ text: '\\avg{}', cursorOffset: 5 });

		const optOnly: MacroDef = { name: 'vecx', kind: 'newcommand', args: 1, optional: 'x', body: '\\mathbf{#1}', source: '\\newcommand{\\vecx}[1][x]{\\mathbf{#1}}', line: 2 };
		expect(macroInsertSnippet(optOnly)).toEqual({ text: '\\vecx', cursorOffset: 5 });
	});
});

describe('dedupeMacros', () => {
	it('keeps unique commands in declaration order and respects renewcommand vs providecommand', () => {
		const p = parsePreamble([
			'\\newcommand{\\R}{\\mathbb{R}}',
			'\\newcommand{\\norm}[1]{\\lVert #1 \\rVert}',
			'\\renewcommand{\\R}{\\mathbf{R}}',
			'\\providecommand{\\norm}[1]{|#1|}',
		].join('\n'));
		const unique = dedupeMacros(p.defs);
		expect(unique.map((d) => [d.name, d.body])).toEqual([
			['R', '\\mathbf{R}'],
			['norm', '\\lVert #1 \\rVert'],
		]);
	});
});

describe('autoReload setting and debounced reload on save', () => {
	it('normalizes autoReload with false as the default', () => {
		expect(normalizeSettings(null).autoReload).toBe(false);
		expect(normalizeSettings({ autoReload: true }).autoReload).toBe(true);
		expect(normalizeSettings({ autoReload: 'yes' as never }).autoReload).toBe(false);
	});

	it('does not reload when autoReload is off or when another file changes', async () => {
		vi.useFakeTimers();
		const { app, plugin } = await makePlugin({ 'Macros.tex': '\\newcommand{\\R}{\\mathbb{R}}', 'Other.md': 'hi' }, { path: 'Macros.tex', autoReload: false });
		const reloadSpy = vi.spyOn(plugin, 'reload');
		plugin.onVaultModify(app.vault.getFileByPath('Macros.tex') as never);
		vi.advanceTimersByTime(AUTO_RELOAD_DEBOUNCE_MS + 100);
		expect(reloadSpy).not.toHaveBeenCalled();

		plugin.settings.autoReload = true;
		plugin.onVaultModify(app.vault.getFileByPath('Other.md') as never);
		vi.advanceTimersByTime(AUTO_RELOAD_DEBOUNCE_MS + 100);
		expect(reloadSpy).not.toHaveBeenCalled();
	});

	it('debounces rapid saves to the active macro file and cancels on unload', async () => {
		vi.useFakeTimers();
		const { app, plugin } = await makePlugin({ 'Macros.tex': '\\newcommand{\\R}{\\mathbb{R}}' }, { path: 'Macros.tex', autoReload: true });
		const reloadSpy = vi.spyOn(plugin, 'reload').mockResolvedValue({ status: 'ok', path: 'Macros.tex', loaded: ['R'], errors: [], refreshed: 0 });
		const file = app.vault.getFileByPath('Macros.tex')!;

		plugin.onVaultModify(file as never);
		vi.advanceTimersByTime(AUTO_RELOAD_DEBOUNCE_MS - 50);
		plugin.onVaultModify(file as never);
		vi.advanceTimersByTime(AUTO_RELOAD_DEBOUNCE_MS - 50);
		expect(reloadSpy).not.toHaveBeenCalled();

		vi.advanceTimersByTime(60);
		expect(reloadSpy).toHaveBeenCalledTimes(1);
		expect(reloadSpy).toHaveBeenCalledWith('startup');

		plugin.onVaultModify(file as never);
		plugin.onunload();
		vi.advanceTimersByTime(AUTO_RELOAD_DEBOUNCE_MS + 100);
		expect(reloadSpy).toHaveBeenCalledTimes(1);
	});
});

describe('MacroInsertModal and editor insertion', () => {
	it('filters macros by command name or body and renders suggestions', () => {
		const app = App.createConfigured__({});
		const defs = parsePreamble('\\newcommand{\\R}{\\mathbb{R}}\n\\newcommand{\\norm}[1]{\\left\\lVert #1 \\right\\rVert}').defs;
		const onPick = vi.fn();
		const modal = new MacroInsertModal(app as never, defs, onPick);

		expect(modal.getSuggestions('')).toHaveLength(2);
		expect(modal.getSuggestions('norm').map((d) => d.name)).toEqual(['norm']);
		expect(modal.getSuggestions('mathbb').map((d) => d.name)).toEqual(['R']);

		const el = createDiv();
		modal.renderSuggestion(defs[1]!, el);
		expect(el.textContent).toContain('\\norm');
		expect(el.textContent).toContain('1 arg');
		expect(el.textContent).toContain('\\left\\lVert #1 \\right\\rVert');

		modal.onChooseSuggestion(defs[1]!);
		expect(onPick).toHaveBeenCalledWith(defs[1]);
	});

	it('inserts snippet at cursor and positions cursor inside first argument braces', async () => {
		const { plugin } = await makePlugin({ 'Macros.tex': '\\newcommand{\\norm}[1]{\\left\\|#1\\right\\|}\n\\newcommand{\\R}{\\mathbb{R}}' }, { path: 'Macros.tex' });
		const replaceSelection = vi.fn();
		const setCursor = vi.fn();
		const editor = {
			getCursor: () => ({ line: 3, ch: 5 }),
			replaceSelection,
			setCursor,
		};

		const modal = await plugin.chooseMacroToInsert(editor as never);
		expect(modal).not.toBeNull();
		const norm = modal!.getSuggestions('norm')[0]!;
		modal!.onChooseSuggestion(norm);
		expect(replaceSelection).toHaveBeenCalledWith('\\norm{}');
		expect(setCursor).toHaveBeenCalledWith({ line: 3, ch: 11 });

		const r = modal!.getSuggestions('\\R')[0]!;
		modal!.onChooseSuggestion(r);
		expect(replaceSelection).toHaveBeenCalledWith('\\R');
		expect(setCursor).toHaveBeenCalledWith({ line: 3, ch: 7 });
	});

	it('returns null cleanly when no file is set, empty, or rejected', async () => {
		const editor = { getCursor: () => ({ line: 0, ch: 0 }), replaceSelection: vi.fn(), setCursor: vi.fn() };
		const a = await makePlugin({});
		expect(await a.plugin.chooseMacroToInsert(editor as never)).toBeNull();

		const b = await makePlugin({ 'Empty.tex': '' }, { path: 'Empty.tex' });
		expect(await b.plugin.chooseMacroToInsert(editor as never)).toBeNull();

		const c = await makePlugin({ 'Bad.tex': '\\require{pkg}\n\\newcommand{\\R}{\\mathbb{R}}' }, { path: 'Bad.tex' });
		expect(await c.plugin.chooseMacroToInsert(editor as never)).toBeNull();
	});
});
