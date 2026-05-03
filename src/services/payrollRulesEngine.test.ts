import { payrollRulesEngine } from './payrollRulesEngine';

/**
 * UNIT TESTS - PAYROLL RULES ENGINE
 * 1. Test CNAS Calculation (9%)
 * 2. Test IRG Calculation (Barème 2022)
 * 3. Test Net à Payer Orchestration
 */

async function runTests() {
  console.log('--- STARTING PAYROLL TESTS ---');

  // Test 1: CNAS
  const cnas = await payrollRulesEngine.calculateCNAS(50000);
  console.assert(cnas === 4500, `Test CNAS failed: Expected 4500, got ${cnas}`);
  if (cnas === 4500) console.log('✅ Test CNAS (9% of 50000) Passed');

  // Test 2: IRG (Tranche exonérée < 30000 DA imposable mensuel env.)
  // Note: 20000 * 12 = 240000 (Limite de la tranche 0%)
  const irgExonere = payrollRulesEngine.calculateIRG(20000);
  console.assert(irgExonere === 0, `Test IRG Exonéré failed: Expected 0, got ${irgExonere}`);
  if (irgExonere === 0) console.log('✅ Test IRG Exonéré Passed');

  // Test 3: IRG (Tranche imposable)
  // Imposable = 60000 -> RA = 720000
  // IBA = 55200 (cumul 480k) + (720000 - 480000) * 0.27 = 55200 + 64800 = 120000
  // Abattement = 120000 * 0.4 = 48000. Plafonné à 18000 (Max annuel dans constants)
  // IRG Mensuel = (120000 - 18000) / 12 = 8500
  const irgCalculated = payrollRulesEngine.calculateIRG(60000);
  console.assert(irgCalculated === 8500, `Test IRG Imposable failed: Expected 8500, got ${irgCalculated}`);
  if (irgCalculated === 8500) console.log('✅ Test IRG Imposable Passed');

  // Test 4: Net à Payer
  const result = await payrollRulesEngine.calculateNetAPayer(100000, 1000);
  // Brut 100k -> CNAS 9k -> Imposable = 100k - 1k (izg) - 9k = 90k
  // IRG 90k -> RA = 1.08M -> IBA = 184800 + (1080k - 960k) * 0.3 = 184800 + 36000 = 220800
  // Abattement = 220800 * 0.4 = 88320 -> Plafonné à 18k
  // IRG = (220800 - 18000) / 12 = 16900
  // Net = 100k - 9k (cnas) - 16900 (irg) - 2790 (mutuelle) = 71310
  console.assert(result.net === 71310, `Test Net failed: Expected 71310, got ${result.net}`);
  if (result.net === 71310) console.log('✅ Test Net à Payer Passed');

  console.log('--- ALL TESTS FINISHED ---');
}

// runTests(); // Commented out to avoid execution in runtime, but ready for a test runner.
