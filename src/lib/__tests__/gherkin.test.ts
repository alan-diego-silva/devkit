import { describe, expect, it } from 'vitest';
import { detectLanguage, formatGherkin, lintGherkin } from '../gherkin';

const MESSY = `@checkout   @smoke
Feature:   Checkout
 As a customer I want to pay
@happy
Scenario: Pay with card
Given a cart with 2 items
   When I pay with a valid card
Then the order is confirmed
  And I receive an email
Scenario Outline: Coupons
  Given a cart worth <total>
  When I apply "<code>"
  Then I pay <final>
  Examples:
  |total|code|final|
  | 100 | SAVE10 | 90 |
  | 50|BIG|50|
`;

describe('gherkin formatter', () => {
  it('indents blocks, puts tags on their own lines and aligns tables', () => {
    expect(formatGherkin(MESSY)).toBe(`@checkout @smoke
Feature: Checkout
  As a customer I want to pay

  @happy
  Scenario: Pay with card
    Given a cart with 2 items
    When I pay with a valid card
    Then the order is confirmed
    And I receive an email

  Scenario Outline: Coupons
    Given a cart worth <total>
    When I apply "<code>"
    Then I pay <final>

    Examples:
      | total | code   | final |
      | 100   | SAVE10 | 90    |
      | 50    | BIG    | 50    |
`);
  });

  it('is idempotent', () => {
    const once = formatGherkin(MESSY);
    expect(formatGherkin(once)).toBe(once);
  });

  it('keeps doc strings and data tables under steps, and indents Rule children', () => {
    const src = `Feature: API
Rule: Orders
Scenario: Create
Given the payload
"""json
{
  "sku": "PEN"
}
"""
When I post it
Then the response has
|field|value|
|status|201|
`;
    expect(formatGherkin(src)).toBe(`Feature: API

  Rule: Orders

    Scenario: Create
      Given the payload
        """json
        {
          "sku": "PEN"
        }
        """
      When I post it
      Then the response has
        | field  | value |
        | status | 201   |
`);
  });

  it('understands Portuguese keywords', () => {
    const src = `# language: pt
Funcionalidade: Login
Cenário: Senha correta
Dado que estou na página de login
Quando informo a senha correta
Então vejo o painel
`;
    expect(detectLanguage(src)).toBe('pt');
    expect(formatGherkin(src)).toBe(`# language: pt
Funcionalidade: Login

  Cenário: Senha correta
    Dado que estou na página de login
    Quando informo a senha correta
    Então vejo o painel
`);
    expect(lintGherkin(src)).toEqual([]);
  });
});

describe('gherkin linter', () => {
  const codes = (src: string) => lintGherkin(src).map((i) => `${i.line}:${i.code}`);

  it('accepts a clean feature', () => {
    expect(lintGherkin(MESSY)).toEqual([]);
  });

  it('finds missing Then, empty scenarios, duplicates and Given after When', () => {
    const src = `Feature: X
Scenario: A
Given one
When two
Scenario: A
Given one
When two
Then three
Given again
Scenario: Empty
`;
    expect(codes(src)).toEqual(['2:no-then', '5:duplicate-name', '9:given-after-when', '10:no-steps']);
  });

  it('checks outlines, placeholders and table shape', () => {
    const src = `Feature: X
Scenario Outline: O
Given <a> and <b>
Then ok
Examples:
| a | c |
| 1 | 2 | 3 |
Scenario Outline: No examples
Given <x>
Then y
`;
    expect(codes(src)).toEqual(['3:unknown-placeholder', '5:unused-column', '7:table-columns', '8:outline-no-examples']);
  });

  it('reports a missing Feature and an unclosed doc string', () => {
    expect(codes('Scenario: S\nGiven a\n"""\ntext\nThen b')).toEqual(['1:no-feature', '3:unclosed-docstring', '1:no-then'].sort((a, b) => parseInt(a) - parseInt(b)));
  });
});
