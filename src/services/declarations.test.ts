import { dasService } from './dasDeclaration';
import { g50Service } from './g50Declaration';

/**
 * UNIT TESTS - DECLARATIONS DZ
 * 1. Test DAS XML Generation
 * 2. Test G50 Calculation
 */

async function runTests() {
  console.log('--- STARTING DECLARATIONS TESTS ---');

  // Test 1: DAS XML Structure
  const records = await dasService.aggregateAnnualSalaries(2024);
  const xml = dasService.generateXML(records);
  console.assert(xml.includes('<DAS_Declaration>'), 'Test DAS: Missing root tag');
  console.assert(xml.includes('<Full_Name>BOUGRINE Lotfi</Full_Name>'), 'Test DAS: Name not found in XML');
  if (xml.includes('<DAS_Declaration>')) console.log('✅ Test DAS XML Generation Passed');

  // Test 2: G50 Date Limite
  const g50 = await g50Service.calculateMonthlyG50(2, 2024);
  console.assert(g50.dateLimite === '2024-03-20', `Test G50: Expected 2024-03-20, got ${g50.dateLimite}`);
  if (g50.dateLimite === '2024-03-20') console.log('✅ Test G50 Calculation & Date Passed');

  // Test 3: G50 Decembre (Year rollover)
  const g50Dec = await g50Service.calculateMonthlyG50(12, 2023);
  console.assert(g50Dec.dateLimite === '2024-01-20', `Test G50 Dec: Expected 2024-01-20, got ${g50Dec.dateLimite}`);
  if (g50Dec.dateLimite === '2024-01-20') console.log('✅ Test G50 Year Rollover Passed');

  console.log('--- ALL TESTS FINISHED ---');
}

// runTests();
