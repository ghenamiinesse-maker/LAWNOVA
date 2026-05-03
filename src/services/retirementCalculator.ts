/**
 * SERVICE CALCULATEUR DE RETRAITE (CNR Algérie)
 * Basé sur la loi 83-12 relative à la retraite, modifiée et complétée.
 */

export interface RetirementData {
  age: number;
  seniority: number;
  seniorityValidated: number;
  legalAge: number;
  tauxAcquis: number;
  isEligible: boolean;
  eligibleDate: string;
  estimatedPension: number;
  warningAbsences: number;
  impactDays: number;
  impactMonths: number;
}

class RetirementCalculator {
  
  /**
   * Calcule les droits à la retraite d'un employé.
   * @param employee Données de l'employé
   * @param absencesJours Jours d'absence injustifiés à déduire
   */
  calculateRetirementData(employee: any, absencesInjustifiees: number = 0): RetirementData {
    const today = new Date();
    const birthDate = new Date(employee.birth_date);
    const recruitmentDate = new Date(employee.recruitment_date || today);
    
    // 1. Détermination de l'âge légal selon le genre (Loi 83-12)
    // Homme: 60 ans, Femme: 55 ans
    const isFemale = employee.gender?.toLowerCase().startsWith('f') || 
                     employee.gender === 'Féminin' || 
                     employee.gender === 'Femme';
    const legalAge = isFemale ? 55 : 60;
    
    // 2. Calcul des dates de ralliement (Âge et Ancienneté)
    const dateAgeLegal = new Date(birthDate);
    dateAgeLegal.setFullYear(birthDate.getFullYear() + legalAge);
    
    // Date pour atteindre 15 ans de service validés (minimum légal)
    const date15AnsService = new Date(recruitmentDate);
    date15AnsService.setFullYear(recruitmentDate.getFullYear() + 15);
    // Les absences injustifiées décalent d'autant de jours le seuil des 15 ans
    date15AnsService.setDate(date15AnsService.getDate() + absencesInjustifiees);
    
    // Date d'éligibilité finale (la plus tardive entre âge et années de service)
    const dateEligibiliteAvecAbsences = new Date(Math.max(dateAgeLegal.getTime(), date15AnsService.getTime()));
    
    // Calcul de l'impact des absences sur la date de départ
    const dateEligibiliteSansAbsences = new Date(Math.max(
      dateAgeLegal.getTime(), 
      new Date(new Date(recruitmentDate).setFullYear(recruitmentDate.getFullYear() + 15)).getTime()
    ));
    
    const impactJours = Math.max(0, Math.ceil((dateEligibiliteAvecAbsences.getTime() - dateEligibiliteSansAbsences.getTime()) / (1000 * 60 * 60 * 24)));
    const impactMois = Math.floor(impactJours / 30);

    // 3. Calcul de l'ancienneté validée et du taux (2.5% par an, max 80%)
    const totalDaysRaw = (today.getTime() - recruitmentDate.getTime()) / (1000 * 60 * 60 * 24);
    const seniorityValidatedYears = Math.max(0, (totalDaysRaw - absencesInjustifiees) / 365.25);
    const tauxAcquis = Math.min(80, Math.floor(seniorityValidatedYears) * 2.5);
    
    // 4. Estimation de la pension (Basée sur ref_salary si présent, sinon gross_salary)
    const refSalary = employee.ref_salary || employee.base_salary || 0;
    const estimatedPension = (refSalary * (tauxAcquis / 100));

    return {
      age: Math.floor((today.getTime() - birthDate.getTime()) / (365.25 * 24 * 60 * 60 * 1000)),
      seniority: Math.floor(seniorityValidatedYears),
      seniorityValidated: seniorityValidatedYears,
      legalAge,
      tauxAcquis,
      isEligible: today >= dateEligibiliteAvecAbsences && seniorityValidatedYears >= 15,
      eligibleDate: dateEligibiliteAvecAbsences.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }),
      estimatedPension,
      warningAbsences: absencesInjustifiees,
      impactDays: impactJours,
      impactMonths: impactMois
    };
  }
}

export const retirementCalculator = new RetirementCalculator();
