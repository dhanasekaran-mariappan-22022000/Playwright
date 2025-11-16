import { test, expect } from '@playwright/test';
import * as OTPAuth from 'otpauth';

const username = process.env.AZURE_USERNAME;
const password = process.env.AZURE_PASSWORD;
const totpSecret = process.env.AZURE_TOTP_SECRET;

test('Azure Portal Login with TOTP MFA', async ({ page }) => {
  await page.goto('https://portal.azure.com');
  await page.getByPlaceholder('Email, phone, or Skype').fill(username);
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByPlaceholder('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();

  // Wait for either TOTP prompt or next step
  const totpInput = await page.waitForSelector('input[aria-label="Enter code"]', { timeout: 5000 }).catch(() => null);
  if (totpInput) {
    const totp = new OTPAuth.TOTP({ secret: totpSecret, digits: 6, period: 30 });
    await totpInput.fill(totp.generate());
    await page.getByRole('button', { name: 'Verify' }).click();
  }

  // Handle consent dialog if present
  try {
    await page.waitForURL('**/Consent/**', { timeout: 3000 });
    await page.getByRole('button', { name: 'Yes' }).click();
  } catch (e) {
    // Consent dialog not shown
  }

  // Save authenticated state for reuse
  await page.context().storageState({ path: 'playwright/.auth/azure.json' });
});