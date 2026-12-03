// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { cssPath, describeMatches, runSelector, suggestLocator } from '../selectors';

const HTML = `
<main>
  <h1>Checkout</h1>
  <form>
    <label for="email">Email address</label>
    <input id="email" type="email">
    <label>Promo code <input name="promo"></label>
    <input type="text" placeholder="Search products">
    <button data-testid="pay-button">Pay now</button>
    <button>Cancel</button>
    <a href="/terms">Terms</a>
    <img src="logo.png" alt="Shop logo">
  </form>
  <ul><li>One</li><li>Two</li><li><span>Three</span> items</li></ul>
</main>`;

const doc = () => new DOMParser().parseFromString(HTML, 'text/html');

describe('selectors', () => {
  it('runs CSS selectors', () => {
    const d = doc();
    expect(runSelector(d, 'button', 'css')).toHaveLength(2);
    expect(runSelector(d, '', 'css')).toEqual([]);
    expect(() => runSelector(d, 'button[', 'css')).toThrow();
  });

  it('suggests Playwright locators in order of robustness', () => {
    const d = doc();
    const loc = (sel: string) => suggestLocator(d.querySelector(sel)!, d);
    expect(loc('[data-testid]')).toBe("page.getByTestId('pay-button')");
    expect(loc('button:not([data-testid])')).toBe("page.getByRole('button', { name: 'Cancel' })");
    expect(loc('a')).toBe("page.getByRole('link', { name: 'Terms' })");
    expect(loc('h1')).toBe("page.getByRole('heading', { name: 'Checkout' })");
    expect(loc('#email')).toBe("page.getByRole('textbox', { name: 'Email address' })");
    expect(loc('[name=promo]')).toBe("page.getByRole('textbox', { name: 'Promo code' })");
    expect(loc('[placeholder]')).toBe("page.getByRole('textbox', { name: 'Search products' })");
    expect(loc('img')).toBe("page.getByRole('img', { name: 'Shop logo' })");
    expect(loc('li')).toBe("page.getByText('One')");
    expect(loc('li:nth-child(3)')).toBe("page.locator('main > ul > li:nth-of-type(3)')");
  });

  it('builds short CSS paths', () => {
    const d = doc();
    expect(cssPath(d.querySelector('li:nth-child(2)')!)).toBe('main > ul > li:nth-of-type(2)');
    expect(cssPath(d.querySelector('#email')!)).toBe('#email');
  });

  it('describes matches with trimmed HTML and text', () => {
    const d = doc();
    const [m] = describeMatches(d, runSelector(d, 'li:nth-child(3)', 'css'));
    expect(m).toEqual({ html: '<li><span>Three</span> items</li>', text: 'Three items', locator: "page.locator('main > ul > li:nth-of-type(3)')" });
  });
});
