import { afterEach, describe, expect, it } from 'vitest';
import { Setting } from 'obsidian';
import { App } from 'obsidian-test-mocks/obsidian';
import {
	PRO_BRAT_CTA_TEXT,
	PRO_SPONSOR_CHECKOUT_URL,
	PRO_VALUE_ACTIVATE_NOTE,
	PRO_VALUE_COMPARE_CTA_TEXT,
	PRO_VALUE_CTA_TEXT,
	PRO_VALUE_HEADLINE,
} from '../src/license/github-obsidian';
import SharedTexPreamblePlugin from '../src/main';
import { SharedTexPreambleSettingTab } from '../src/settings';
import { bindPro, proGoUrl, resetPro } from '../src/pro';
import manifest from '../manifest.json';

afterEach(() => resetPro());

function fakePro(active: boolean) {
	return {
		isPro: () => active,
		hasToken: () => active,
		isChecking: () => false,
		getState: () => ({ status: active ? 'pro' : 'signed-out', lastAttemptAt: 0 }),
		onChange: () => () => undefined,
	};
}

describe('ProValueCard and Rank 14 Pro upgrades', () => {
	it('renders the Pro value card in settings when free and hides it when Pro', () => {
		const app = App.createConfigured__({ files: { 'Macros.tex': '\\newcommand{\\R}{\\mathbb{R}}' } });
		const plugin = new SharedTexPreamblePlugin(app as never, manifest as never);
		const tab = new SharedTexPreambleSettingTab(app as never, plugin);
		const row = tab.getSettingDefinitions().find((item) => 'name' in item && item.name === 'Pro catalog value');
		expect(row).toBeDefined();
		if (!row || !('render' in row) || !row.render || !('visible' in row) || !row.visible) throw new Error('Missing Pro value card row');
		expect(row.visible()).toBe(true);
		const setting = new Setting(document.createElement('div'));
		row.render(setting, {} as never);
		expect(setting.settingEl.textContent).toContain(PRO_VALUE_HEADLINE);
		expect(PRO_VALUE_HEADLINE).toContain('278+');
		expect(PRO_VALUE_COMPARE_CTA_TEXT).toContain('278+');
		expect(PRO_BRAT_CTA_TEXT).toContain('141+');
		const primary = setting.settingEl.querySelector<HTMLAnchorElement>('a.pf-pro-value-card-cta-primary');
		expect(primary?.getAttribute('href')).toBe(PRO_SPONSOR_CHECKOUT_URL);
		expect(primary?.getAttribute('href')).toContain('tier_id=690565');
		expect(primary?.textContent).toBe(PRO_VALUE_CTA_TEXT);
		const link = setting.settingEl.querySelector<HTMLAnchorElement>('a.pf-pro-value-card-cta');
		expect(link?.getAttribute('href')).toBe('https://notemods.com/pro/go?p=shared-tex-preamble&s=settings');
		expect(link?.textContent).toBe(PRO_VALUE_COMPARE_CTA_TEXT);
		const brat = setting.settingEl.querySelector<HTMLAnchorElement>('a.pf-pro-value-card-brat');
		expect(brat?.textContent).toBe(PRO_BRAT_CTA_TEXT);
		expect(setting.settingEl.querySelectorAll('ul.pf-pro-value-card-features li').length).toBe(3);
		expect(setting.settingEl.querySelector('p.pf-pro-value-card-activate')?.textContent).toBe(PRO_VALUE_ACTIVATE_NOTE);

		plugin.pro = fakePro(true) as never;
		expect(row.visible()).toBe(false);
	});

	it('gates previewActiveErrors when free and opens preview when Pro', async () => {
		const app = App.createConfigured__({ files: { 'Macros/Physics.tex': '\\newcommand{\\ket}[1]{|#1\\rangle}' } });
		const plugin = new SharedTexPreamblePlugin(app as never, manifest as never);
		plugin.settings.libraries = [{ name: 'Physics', path: 'Macros/Physics.tex' }];
		plugin.settings.active = 'Physics';

		expect(proGoUrl('error-preview')).toBe('https://notemods.com/pro/go?p=shared-tex-preamble&s=error-preview');
		expect(await plugin.previewActiveErrors()).toBeNull();

		bindPro(fakePro(true) as never);
		const modal = await plugin.previewActiveErrors();
		expect(modal).not.toBeNull();
		modal?.close();
	});
});
