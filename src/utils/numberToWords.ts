/**
 * Converts a number (e.g., 1234.56) to French words (specifically for Algerian Dinars).
 */
export function numberToWords(amount: number): string {
  const units = ['', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf'];
  const tens = ['', 'dix', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante-dix', 'quatre-vingts', 'quatre-vingt-dix'];
  const teens = ['dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf'];

  function convertGroup(n: number): string {
    let result = '';
    const h = Math.floor(n / 100);
    const remaining = n % 100;

    if (h > 0) {
      if (h === 1) result += 'cent ';
      else result += units[h] + ' cent ';
    }

    if (remaining > 0) {
      if (remaining < 10) {
        result += units[remaining];
      } else if (remaining < 20) {
        result += teens[remaining - 10];
      } else {
        const t = Math.floor(remaining / 10);
        const u = remaining % 10;
        if (t === 7) {
          result += 'soixante-' + teens[u];
        } else if (t === 9) {
          result += 'quatre-vingt-' + teens[u];
        } else {
          result += tens[t] + (u === 1 ? ' et un' : (u > 0 ? '-' + units[u] : ''));
        }
      }
    }
    return result.trim();
  }

  if (amount === 0) return 'Zéro dinar';

  const intPart = Math.floor(amount);
  const decPart = Math.round((amount - intPart) * 100);

  let finalWords = '';

  const billions = Math.floor(intPart / 1000000000);
  const millions = Math.floor((intPart % 1000000000) / 1000000);
  const thousands = Math.floor((intPart % 1000000) / 1000);
  const remainder = intPart % 1000;

  if (billions > 0) {
    finalWords += convertGroup(billions) + (billions > 1 ? ' milliards ' : ' milliard ');
  }
  if (millions > 0) {
    finalWords += convertGroup(millions) + (millions > 1 ? ' millions ' : ' million ');
  }
  if (thousands > 0) {
    if (thousands === 1) finalWords += 'mille ';
    else finalWords += convertGroup(thousands) + ' mille ';
  }
  if (remainder > 0 || finalWords === '') {
    finalWords += convertGroup(remainder);
  }

  finalWords = finalWords.trim() + ' dinars';

  if (decPart > 0) {
    finalWords += ' et ' + convertGroup(decPart) + ' centimes';
  }

  return finalWords.charAt(0).toUpperCase() + finalWords.slice(1);
}
