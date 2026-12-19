// GENERATED from docs/plantillas-medical-conditions.md (16/12/2026, with the starting levels of 19/12/2026; Opción de Claude, clinical review by Irene pending).
// The five templates of Medical Conditions: each with its communication plan and its risk minimisation plan (Irene,
// 16/12/2026). {child}, {service} are replaced when a plan is created. Each risk starts with a level ("consequence.likelihood" of the ACECQA matrix; Irene, 19/12/2026): Low = minor.unlikely, Moderate = moderate.possible, High = major.unlikely, Critical = major.likely. The plan changes it for the child.
// Do not edit by hand: the doc is the source; this is its data.

export type SeedTemplate = {
  key: string;
  name: string;
  description: string;
  comm: { who: string; will: string }[];
  risks: { risk: string; strategy: string; who: "educator" | "parent" | "service" | "educator_parent"; level?: string }[];
};

export const MEDICAL_CONDITION_SEEDS: SeedTemplate[] = [
  {
    "key": "allergy",
    "name": "Allergy minimisation plan",
    "description": "Food, insect and other allergies with a risk of anaphylaxis.",
    "comm": [
      {
        "who": "Educator",
        "will": "Will complete an Incident, Injury, Trauma and Illness form and advise you when your child requires medication."
      },
      {
        "who": "Educator",
        "will": "Will develop a risk minimisation plan in consultation with {child}'s parents."
      },
      {
        "who": "Educator",
        "will": "May enquire about {child}'s health to check if there have been any changes in the condition or treatment."
      },
      {
        "who": "Educator",
        "will": "Acknowledge a copy of the Medical Conditions Policy has been provided and is available in the service."
      },
      {
        "who": "Educator",
        "will": "Advise all new relief educators, volunteers or students about the location of {child}'s ASCIA Action Plan, risk minimisation plan and medication as part of their induction."
      },
      {
        "who": "Supervisor",
        "will": "Review {child}'s ASCIA Action Plan, risk minimisation plan and communication plan once per year and seek feedback from educators about any issues or concerns they may have about the medical condition."
      },
      {
        "who": "Supervisor",
        "will": "Regularly remind parents of children with health care needs, allergies or diagnosed medical conditions to update their child's medical management plan, risk minimisation information and medication information through emails and newsletters."
      },
      {
        "who": "Supervisor",
        "will": "Update a child's enrolment and medical information as soon as possible after parents update the information."
      },
      {
        "who": "Parents",
        "will": "Advise the nominated supervisor and educators of changes in the ASCIA Action Plan or medication as soon as possible after the change, and immediately provide an updated ASCIA Action Plan, medication, and medication authorisation (if relevant)."
      },
      {
        "who": "Parents",
        "will": "Provide an updated ASCIA Action Plan annually, whenever it is updated or before expiry."
      },
      {
        "who": "Parents",
        "will": "Advise educators in writing on arrival of symptoms requiring medication administration in the past 48 hours and the cause (if known)."
      },
      {
        "who": "Parents",
        "will": "Complete a Medication form (Care > Medication) for the educator to administer any medication."
      },
      {
        "who": "Educator",
        "will": "Will tell you the same day if any food or product that contains {child}'s allergen was brought into the service or used in an activity."
      },
      {
        "who": "Supervisor",
        "will": "Remind the families of the other children, regularly, which foods must not be brought to the service."
      },
      {
        "who": "Parents",
        "will": "Tell the educator about any new allergy, any reaction at home and any change of the adrenaline auto-injector (brand or dose)."
      }
    ],
    "risks": [
      {
        "risk": "General",
        "strategy": "This plan, with its communication plan and risk minimisation plan, is completed in consultation with the parents and signed by the parents, the educator and the coordinator. Link to the medical conditions policy.",
        "who": "service",
        "level": "moderate.possible"
      },
      {
        "risk": "Medical management plan",
        "strategy": "A current medical management plan (for example the ASCIA Action Plan for Anaphylaxis) completed and signed by the child's doctor is in this plan before care starts. It is displayed in the service where educators can see it at once (with the child's photo, where the parents agree) and is not locked away. The parents give an updated plan every year, whenever it changes, or before it expires.",
        "who": "educator_parent",
        "level": "major.unlikely"
      },
      {
        "risk": "Identified triggers",
        "strategy": "Ensure that all required documentation is completed before care starts. The known triggers and the reaction each one can cause are written in this plan and every educator who looks after {child} knows them.",
        "who": "educator",
        "level": "major.unlikely"
      },
      {
        "risk": "Medication: adrenaline auto-injector and other medication",
        "strategy": "Medication is provided by the parents, in its original labelled container with the child's name and in date. It is kept where it can be reached at once by educators and out of the reach of children, away from heat and light (not in the fridge). A written note close to the medical management plan says where it is. The expiry date is checked every month and the parents are asked for a new one before it expires.",
        "who": "educator_parent",
        "level": "major.likely"
      },
      {
        "risk": "Authorisation to give medication (Regulations 92 to 94)",
        "strategy": "Medication is only given with the written authorisation of the parents and recorded in a Medication form. In an anaphylaxis or asthma emergency it can be given without authorisation (Regulation 94): the parents and the service are told as soon as possible.",
        "who": "educator",
        "level": "moderate.possible"
      },
      {
        "risk": "New professionals in contact with {child}",
        "strategy": "Ensure any relief educator, assistant, volunteer or any other professional who is in contact with {child} reads the medical condition plan, is shown where the plan and the medication are, and signs an acknowledgment document.",
        "who": "educator",
        "level": "major.unlikely"
      },
      {
        "risk": "The medication date is due",
        "strategy": "Check the medication quarterly.",
        "who": "educator_parent",
        "level": "major.unlikely"
      },
      {
        "risk": "Medical condition changed and {service} has no information for managing it",
        "strategy": "Check with the family if the situation changes and update all the documentation. Review this plan every 12 months, after any reaction or incident, and whenever the doctor changes the plan or the medication.",
        "who": "service",
        "level": "major.unlikely"
      },
      {
        "risk": "Changes in the service",
        "strategy": "Before a new child starts, a new food or product is used, a pet is brought in, or the routine or the menu changes, check it against this plan and talk to the family when it can affect {child}.",
        "who": "educator",
        "level": "major.unlikely"
      },
      {
        "risk": "Training",
        "strategy": "The educator holds current approved first aid, anaphylaxis management and emergency asthma management training (Regulation 136(3)). Allergy awareness training is repeated at least every two years.",
        "who": "educator",
        "level": "major.unlikely"
      },
      {
        "risk": "Going on outings: medication unavailable",
        "strategy": "Always have {child}'s medical action plan, the medication and a charged phone with me when leaving the house, and check them before leaving.",
        "who": "educator",
        "level": "major.likely"
      },
      {
        "risk": "Transporting children",
        "strategy": "{child}'s action plan and medication travel in the vehicle within reach of the educator, not in the boot. No food that contains the allergen is eaten in the vehicle.",
        "who": "educator",
        "level": "major.unlikely"
      },
      {
        "risk": "Playgroups, excursions and visits to other services",
        "strategy": "All educators and adults must be made aware of {child}'s medical condition to avoid raising any triggers. Indicate where the medical plan plan and medication are. Make others aware of the risk of cross-contamination during food storage, preparation and serving. Check {child}'s plate before serving. Do not share straws, cups, cutlery and other food utensils. If possible, bring food you know is safe.",
        "who": "educator",
        "level": "major.unlikely"
      },
      {
        "risk": "Food provided by the family",
        "strategy": "Food and drinks brought from home are labelled with {child}'s name, kept separate and checked with the parents. {child} only eats food provided or approved by the parents.",
        "who": "educator_parent",
        "level": "major.unlikely"
      },
      {
        "risk": "Food brought by other families",
        "strategy": "The families of the other children are told which foods must not be brought (including products that may contain the allergen) and are reminded regularly, for example through emails and newsletters.",
        "who": "service",
        "level": "major.unlikely"
      },
      {
        "risk": "Accidental contact with allergens: preparing and serving meals",
        "strategy": "Always read the food label, even if the product has been bought and eaten safely before, including \"may contain\" statements. If there is no label and you cannot get clear information, the food will not be served. Call the manufacturer if you are unsure. Use separate cutting boards, cutlery and utensils, and plates of a different colour for {child}. Keep known allergen information cards on the front of the fridge.",
        "who": "educator",
        "level": "major.unlikely"
      },
      {
        "risk": "Accidental contact with allergens: during meals",
        "strategy": "{child} sits on a side of the table next to the educator. Children are taught not to share food. Close supervision 100% at mealtime. Educate and communicate to the other children that {child} can not eat certain foods or it will make them sick or itchy.",
        "who": "educator",
        "level": "major.unlikely"
      },
      {
        "risk": "Before and after meals",
        "strategy": "Wash {child}'s hands before and after meals and the hands of the other children after they eat. Make sure there are no food scraps left on the table or floor. After each meal, wipe the table, the floor and the high chairs. {child} waits until the table is clean before leaving the seat.",
        "who": "educator",
        "level": "moderate.possible"
      },
      {
        "risk": "Isolating food allergen products at the premises",
        "strategy": "All food that contains the allergen is stored out of the reach of children, in its original packaging and apart from the rest of the food.",
        "who": "educator",
        "level": "moderate.possible"
      },
      {
        "risk": "Accidental contact with allergens: cooking activities",
        "strategy": "No activities using the allergen or products that contain it. Read all labels, including \"may contain\" statements, before use.",
        "who": "educator",
        "level": "major.unlikely"
      },
      {
        "risk": "Accidental contact with allergens: science, art, craft and sensory play",
        "strategy": "Avoid activities with known allergens. Read the labels of other products for traces (for example play dough, paints, pasta, rice or egg cartons). Ensure containers used by children at risk of anaphylaxis do not contain allergens. Face painting and similar activities are discussed with the parents first, as the products may contain food allergens.",
        "who": "educator",
        "level": "major.unlikely"
      },
      {
        "risk": "Parties, birthday celebrations and food rewards",
        "strategy": "Discuss with the parents in advance. {child} eats only food provided or approved by the parents. Food is not used as a reward.",
        "who": "educator",
        "level": "major.unlikely"
      },
      {
        "risk": "Bottles, lunch box and personal items",
        "strategy": "{child}'s bottle, lunch box and personal items are labelled and kept separate from the rest. {child} learns, as far as their age allows, where the bottle is kept and to tell an adult if they feel unwell.",
        "who": "educator",
        "level": "moderate.possible"
      },
      {
        "risk": "Changing nappies and applying sunscreen",
        "strategy": "Check the ingredients of all creams, sunscreen and skin products for the allergen (including other names for it) before use.",
        "who": "educator",
        "level": "minor.unlikely"
      },
      {
        "risk": "Insect stings (only if the allergy is to insect venom)",
        "strategy": "Keep the outdoor area free of hives, nests and fallen fruit. Children wear shoes outdoors. Take the medication to the outdoor area.",
        "who": "educator",
        "level": "major.unlikely"
      },
      {
        "risk": "Mild to moderate allergic reaction",
        "strategy": "Stay with {child}, call for help and locate the medication. Follow the medical action plan (for example give the antihistamine as written in it), phone the parents and watch closely for signs that the reaction is getting worse. If any sign of anaphylaxis appears, follow the anaphylaxis steps.",
        "who": "educator",
        "level": "major.unlikely"
      },
      {
        "risk": "Anaphylaxis",
        "strategy": "Signs: difficult or noisy breathing, swelling of the tongue, swelling or tightness in the throat, wheeze or persistent cough, difficulty talking or hoarse voice, persistent dizziness or collapse, pale and floppy. Follow {child}'s action plan: 1. Lay {child} flat; do not allow them to stand or walk. 2. Give the adrenaline auto-injector. If in doubt, give it. 3. Phone an ambulance (000). 4. Phone the parents. 5. Give further adrenaline if there is no response after 5 minutes. 6. Start CPR if {child} is unresponsive and not breathing normally.",
        "who": "educator",
        "level": "major.likely"
      },
      {
        "risk": "After a reaction or an emergency",
        "strategy": "Complete the Incident, Injury, Trauma and Illness record as soon as practicable and notify the parents and {service}. {service} reports a serious incident to the regulatory authority when it is required. The plan is reviewed with the parents before {child} returns, and the medication that was used is replaced.",
        "who": "service",
        "level": "moderate.possible"
      },
      {
        "risk": "Communication with the family",
        "strategy": "The parents tell the educator in writing on arrival of any symptoms that needed medication in the past 48 hours and the cause, if known. Every conversation about the condition goes through Chat or is written as a note in the History of this plan.",
        "who": "educator_parent",
        "level": "moderate.possible"
      }
    ]
  },
  {
    "key": "asthma",
    "name": "Asthma minimisation plan",
    "description": "Asthma and other breathing conditions.",
    "comm": [
      {
        "who": "Educator",
        "will": "Will complete an Incident, Injury, Trauma and Illness form and advise you when your child requires medication."
      },
      {
        "who": "Educator",
        "will": "Will develop a risk minimisation plan in consultation with {child}'s parents."
      },
      {
        "who": "Educator",
        "will": "May enquire about {child}'s health to check if there have been any changes in the condition or treatment."
      },
      {
        "who": "Educator",
        "will": "Acknowledge a copy of the Medical Conditions Policy has been provided and is available in the service."
      },
      {
        "who": "Educator",
        "will": "Advise all new relief educators, volunteers or students about the location of {child}'s Asthma Action Plan, risk minimisation plan and medication as part of their induction."
      },
      {
        "who": "Supervisor",
        "will": "Review {child}'s Asthma Action Plan, risk minimisation plan and communication plan once per year and seek feedback from educators about any issues or concerns they may have about the medical condition."
      },
      {
        "who": "Supervisor",
        "will": "Regularly remind parents of children with health care needs, allergies or diagnosed medical conditions to update their child's medical management plan, risk minimisation information and medication information through emails and newsletters."
      },
      {
        "who": "Supervisor",
        "will": "Update a child's enrolment and medical information as soon as possible after parents update the information."
      },
      {
        "who": "Parents",
        "will": "Advise the nominated supervisor and educators of changes in the Asthma Action Plan or medication as soon as possible after the change, and immediately provide an updated Asthma Action Plan, medication, and medication authorisation (if relevant)."
      },
      {
        "who": "Parents",
        "will": "Provide an updated Asthma Action Plan annually, whenever it is updated or before expiry."
      },
      {
        "who": "Parents",
        "will": "Advise educators in writing on arrival of symptoms requiring medication administration in the past 48 hours and the cause (if known)."
      },
      {
        "who": "Parents",
        "will": "Complete a Medication form (Care > Medication) for the educator to administer any medication."
      },
      {
        "who": "Educator",
        "will": "Will tell you the same day if {child} needed the reliever, and how many puffs."
      },
      {
        "who": "Parents",
        "will": "Tell the educator about a night cough, a recent attack or a visit to the doctor or hospital, and any change in the reliever or the preventer."
      }
    ],
    "risks": [
      {
        "risk": "General",
        "strategy": "This plan, with its communication plan and risk minimisation plan, is completed in consultation with the parents and signed by the parents, the educator and the coordinator. Link to the medical conditions policy.",
        "who": "service",
        "level": "moderate.possible"
      },
      {
        "risk": "Asthma Action Plan",
        "strategy": "A current Asthma Action Plan completed and signed by the child's doctor is in this plan before care starts. It is displayed in the service where educators can see it at once and is not locked away. The parents give an updated plan every year, whenever it changes (for example after a hospital visit or a change of medication), or before it expires.",
        "who": "educator_parent",
        "level": "major.unlikely"
      },
      {
        "risk": "Identified triggers",
        "strategy": "Ensure that all required documentation is completed before care starts. The known triggers are written in this plan and every educator who looks after {child} knows them. The asthma action plan is completed by a health care professional and displayed in the service.",
        "who": "educator",
        "level": "major.unlikely"
      },
      {
        "risk": "Medication: reliever, spacer and preventer",
        "strategy": "The reliever puffer and the spacer (with a mask if {child} needs one) are provided by the parents, labelled with {child}'s name and in date. The puffer is stored in {child}'s medication bag in the service, within reach of educators and out of the reach of children. A written note close to the Asthma Action Plan says where it is. The expiry date and the dose counter are checked every month. Any preventer medication given in care follows the written authorisation of the parents.",
        "who": "educator_parent",
        "level": "major.likely"
      },
      {
        "risk": "Authorisation to give medication (Regulations 92 to 94)",
        "strategy": "Medication is only given with the written authorisation of the parents and recorded in a Medication form. In an asthma emergency it can be given without authorisation (Regulation 94): the parents and the service are told as soon as possible.",
        "who": "educator",
        "level": "moderate.possible"
      },
      {
        "risk": "Cleaning the spacer",
        "strategy": "{child}'s spacer is not shared. It is washed in warm water with a little detergent about once a week, left to air dry without rubbing, and replaced when it is cracked or worn.",
        "who": "educator_parent",
        "level": "minor.unlikely"
      },
      {
        "risk": "New professionals in contact with the child",
        "strategy": "Ensure any relief educator, assistant, volunteer or any other professional who is in contact with {child} reads the medical condition plan, is shown where the Asthma Action Plan and the medication are, and signs an acknowledgment document.",
        "who": "educator",
        "level": "major.unlikely"
      },
      {
        "risk": "The medication date is due",
        "strategy": "Check the medication quarterly.",
        "who": "educator_parent",
        "level": "major.unlikely"
      },
      {
        "risk": "Medical condition changed and {service} has no information for managing it",
        "strategy": "Check with the families if the situation has changed and update all the documentation. Review this plan every 12 months, after any asthma attack that needed an ambulance, and whenever the doctor changes the plan or the medication.",
        "who": "service",
        "level": "major.unlikely"
      },
      {
        "risk": "Training",
        "strategy": "The educator holds current approved first aid and emergency asthma management training (Regulation 136(3)). Educators know the early warning signs of asthma: cough, wheeze, shortness of breath, tight chest, fast breathing or a child who stops playing.",
        "who": "educator",
        "level": "major.unlikely"
      },
      {
        "risk": "Going on outings: medication unavailable",
        "strategy": "Always have {child}'s Asthma Action Plan, the reliever puffer and the spacer in the medical bag with me when leaving the house, together with a charged phone. Check them before leaving and avoid places with heavy smoke, freshly cut grass or a lot of pollen on bad days.",
        "who": "educator",
        "level": "major.likely"
      },
      {
        "risk": "Transporting children",
        "strategy": "{child}'s Asthma Action Plan, reliever puffer and spacer travel in the vehicle within reach of the educator, not in the boot. No smoking in the vehicle at any time.",
        "who": "educator",
        "level": "major.unlikely"
      },
      {
        "risk": "Playgroups",
        "strategy": "If excursions are made to other FDC or playgroups, all the educators must be aware of the medical condition of {child}, to avoid any asthma triggers.",
        "who": "educator",
        "level": "moderate.possible"
      },
      {
        "risk": "Physical activity",
        "strategy": "Follow the Asthma Action Plan about using the reliever before exercise. Warm up before active play and allow {child} to rest when needed. Monitor {child}'s coughing and breathing and make sure they are not wheezing.",
        "who": "educator",
        "level": "moderate.possible"
      },
      {
        "risk": "Colds, flu and other respiratory infections",
        "strategy": "Monitor {child}'s coughing and breathing during the winter flu season and when any virus is going around. Encourage hand washing for everybody. Contact the parents if symptoms appear, and ask them to talk to the doctor about the plan.",
        "who": "educator_parent",
        "level": "moderate.possible"
      },
      {
        "risk": "Rest time and sleep",
        "strategy": "Keep the reliever puffer and the spacer within reach during rest time. Check {child} regularly and watch for night-time cough, noisy breathing or wheeze.",
        "who": "educator",
        "level": "moderate.possible"
      },
      {
        "risk": "Smoke, bushfire smoke and air pollution",
        "strategy": "No smoking in the premises, the garden or the vehicle. On days with a lot of smoke or poor air quality, keep the windows closed and play indoors. Close the windows if there is a lot of smoke or air pollutants outside.",
        "who": "educator",
        "level": "major.unlikely"
      },
      {
        "risk": "Thunderstorm asthma and pollen season",
        "strategy": "In the pollen season and before or during a thunderstorm, check the weather and air alerts, keep {child} indoors with the windows closed and the plan and the reliever close.",
        "who": "educator",
        "level": "major.unlikely"
      },
      {
        "risk": "Dust, mould and strong smells",
        "strategy": "Keep the care area clean and dry, ventilate it, and vacuum and dust when the children are not there. Avoid aerosol sprays, air fresheners, strong perfumes and fumes. Use cleaning products when {child} is not present and rinse surfaces well.",
        "who": "educator",
        "level": "moderate.possible"
      },
      {
        "risk": "Child having an asthma attack",
        "strategy": "Follow {child}'s Asthma Action Plan. If there is none or it is not clear, follow Asthma First Aid: sit {child} upright and stay with them, give 4 separate puffs of the reliever through the spacer, one puff at a time with 4 breaths after each puff, wait 4 minutes, and if there is no improvement give 4 more puffs. Call an ambulance on 000 if {child} needs a reliever more than every half an hour, has blue lips, has difficulty speaking, is frightened or exhausted, or does not improve. Then call the parents and {service} for advice.",
        "who": "educator",
        "level": "major.likely"
      },
      {
        "risk": "After an asthma attack",
        "strategy": "Complete the Incident, Injury, Trauma and Illness record once the event has been addressed and notify the parents and {service}. {service} reports a serious incident to the regulatory authority when it is required. Ask the parents to review the Asthma Action Plan with the doctor and replace the medication that was used.",
        "who": "service",
        "level": "moderate.possible"
      },
      {
        "risk": "Child's unidentified triggers: exposure to smoke and air pollutants",
        "strategy": "If {child} reacts to this unidentified trigger: close windows if there is a lot of smoke or air pollutants outside. Wash your hands and the child's hands and face. Change the child's clothes. Contact the parents or guardians. Ask for this plan to be reviewed.",
        "who": "educator",
        "level": "moderate.possible"
      },
      {
        "risk": "Child's unidentified triggers: winter flu season and the underlying virus",
        "strategy": "If {child} reacts to this unidentified trigger: monitor the child's coughing and breathing and ensure they are not wheezing. Contact the parents or guardians. Ask for this plan to be reviewed.",
        "who": "educator",
        "level": "moderate.possible"
      },
      {
        "risk": "Child's unidentified triggers: exposure to dust and pollens",
        "strategy": "If {child} reacts to this unidentified trigger: move to an indoor area without plants and with closed windows. Wash your hands and the child's hands and face. Change the child's clothes. Contact the parents or guardians. Ask for this plan to be reviewed.",
        "who": "educator",
        "level": "moderate.possible"
      },
      {
        "risk": "Child's unidentified triggers: exposure to cold temperature",
        "strategy": "If {child} reacts to this unidentified trigger: go to a warm indoor area and make sure the child wears warm clothes. Contact the parents or guardians. Ask for this plan to be reviewed.",
        "who": "educator",
        "level": "minor.unlikely"
      },
      {
        "risk": "Child's unidentified triggers: exposure to animals",
        "strategy": "If {child} reacts to this unidentified trigger: remove the animal to another area. Wash your hands and the child's hands and face. Change the child's clothes. Contact the parents or guardians. Ask for this plan to be reviewed.",
        "who": "educator",
        "level": "minor.unlikely"
      },
      {
        "risk": "Child's unidentified triggers: physical activity causing an asthma attack",
        "strategy": "If {child} reacts to this unidentified trigger: monitor the child's coughing and breathing and ensure they are not wheezing. Contact the parents or guardians. Ask for this plan to be reviewed.",
        "who": "educator",
        "level": "moderate.possible"
      },
      {
        "risk": "Communication with the family",
        "strategy": "The parents tell the educator in writing on arrival of any symptoms that needed medication in the past 48 hours and the cause, if known. Every conversation about the condition goes through Chat or is written as a note in the History of this plan.",
        "who": "educator_parent",
        "level": "moderate.possible"
      }
    ]
  },
  {
    "key": "diabetes",
    "name": "Diabetes minimisation plan",
    "description": "Type 1 diabetes.",
    "comm": [
      {
        "who": "Educator",
        "will": "Will complete an Incident, Injury, Trauma and Illness form and advise you when your child requires medication."
      },
      {
        "who": "Educator",
        "will": "Will develop a risk minimisation plan in consultation with {child}'s parents."
      },
      {
        "who": "Educator",
        "will": "May enquire about {child}'s health to check if there have been any changes in the condition or treatment."
      },
      {
        "who": "Educator",
        "will": "Acknowledge a copy of the Medical Conditions Policy has been provided and is available in the service."
      },
      {
        "who": "Educator",
        "will": "Advise all new relief educators, volunteers or students about the location of {child}'s Diabetes Management Plan, risk minimisation plan and medication as part of their induction."
      },
      {
        "who": "Supervisor",
        "will": "Review {child}'s Diabetes Management Plan, risk minimisation plan and communication plan once per year and seek feedback from educators about any issues or concerns they may have about the medical condition."
      },
      {
        "who": "Supervisor",
        "will": "Regularly remind parents of children with health care needs, allergies or diagnosed medical conditions to update their child's medical management plan, risk minimisation information and medication information through emails and newsletters."
      },
      {
        "who": "Supervisor",
        "will": "Update a child's enrolment and medical information as soon as possible after parents update the information."
      },
      {
        "who": "Parents",
        "will": "Advise the nominated supervisor and educators of changes in the Diabetes Management Plan or medication as soon as possible after the change, and immediately provide an updated Diabetes Management Plan, medication, and medication authorisation (if relevant)."
      },
      {
        "who": "Parents",
        "will": "Provide an updated Diabetes Management Plan annually, whenever it is updated or before expiry."
      },
      {
        "who": "Parents",
        "will": "Advise educators in writing on arrival of symptoms requiring medication administration in the past 48 hours and the cause (if known)."
      },
      {
        "who": "Parents",
        "will": "Complete a Medication form (Care > Medication) for the educator to administer any medication."
      },
      {
        "who": "Educator",
        "will": "Will write down every glucose check and every low or high, and tell you at pick-up."
      },
      {
        "who": "Parents",
        "will": "Tell the educator at drop-off about any low or high overnight, the morning reading if the plan asks for it, and any change in the insulin, the pump or the sensor."
      },
      {
        "who": "Parents",
        "will": "Show every educator how the pump and the sensor alarms sound and what to do, before care starts."
      }
    ],
    "risks": [
      {
        "risk": "General",
        "strategy": "This plan, with its communication plan and risk minimisation plan, is completed in consultation with the parents and the child's diabetes team, and signed by the parents, the educator and the coordinator. Link to the medical conditions policy.",
        "who": "service",
        "level": "moderate.possible"
      },
      {
        "risk": "Diabetes Management Plan",
        "strategy": "A current plan completed and signed by the child's doctor or diabetes team is attached before care starts. It says the glucose targets, when to check, what to do for a low and a high, who gives insulin, and when to call 000. It is displayed where educators can see it at once. The parents give an updated plan every year and whenever the insulin, the pump or the targets change.",
        "who": "educator",
        "level": "major.unlikely"
      },
      {
        "risk": "Identified triggers and signs",
        "strategy": "The signs of a low (pale, shaky, sweaty, hungry, grumpy, headache, drowsy, confused) and of a high (very thirsty, passing urine often, tired, tummy pain, nausea) are written in this plan, as this child shows them. Every educator who looks after {child} knows them. Young children often cannot say how they feel: a sudden change in behaviour is checked.",
        "who": "educator",
        "level": "major.unlikely"
      },
      {
        "risk": "Medication and equipment",
        "strategy": "Insulin (pen or pump), glucose meter and strips or sensor reader, fast-acting carbohydrate (glucose gel, jelly beans or juice), snacks, ketone strips and glucagon if the doctor has prescribed it are provided by the parents, labelled with {child}'s name and in date. They are kept where educators can reach them at once and out of the reach of children. Insulin is kept away from heat and sunlight, and spare unopened insulin in the fridge. A written note close to the plan says where everything is.",
        "who": "educator_parent",
        "level": "major.unlikely"
      },
      {
        "risk": "Authorisation to give medication (Regulations 92 to 94)",
        "strategy": "Insulin, glucagon and any other medication are only given with the written authorisation of the parents and recorded in a Medication form. The emergency exception of Regulation 94 covers anaphylaxis and asthma only: for a severe low, the authorisation for glucagon must be in place before care starts.",
        "who": "educator",
        "level": "moderate.possible"
      },
      {
        "risk": "Who gives insulin and checks glucose",
        "strategy": "Only the person named in the plan gives or changes insulin (the parent, the child's own carer or an educator trained and authorised in writing by the doctor). Educators never change pump settings. If nobody trained is on duty, the service tells the parents before the day starts and the plan says what happens.",
        "who": "service",
        "level": "major.unlikely"
      },
      {
        "risk": "Training",
        "strategy": "The educator holds current approved first aid, anaphylaxis management and emergency asthma management training (Regulation 136(3)), and has been shown by the parents or the diabetes team how to check glucose, treat a low and use the equipment of this child. The training is repeated every year or when the equipment changes.",
        "who": "educator",
        "level": "major.unlikely"
      },
      {
        "risk": "New professionals in contact with {child}",
        "strategy": "Ensure any relief educator, assistant, volunteer or other professional who is in contact with {child} reads this plan, is shown where the plan, the medication and the kit are, and signs an acknowledgment document.",
        "who": "educator",
        "level": "major.unlikely"
      },
      {
        "risk": "The medication or equipment date is due",
        "strategy": "Check the expiry dates of the insulin, the strips, the ketone strips, the glucose gel and the glucagon every month, and the battery of the meter or the reader. Tell the parents in time to replace them.",
        "who": "educator_parent",
        "level": "moderate.possible"
      },
      {
        "risk": "Medical condition changed and {service} has no information for managing it",
        "strategy": "Check with the family if the situation changes and update all the documentation. Review this plan every 12 months, after any severe low or high, and whenever the doctor changes the plan, the insulin or the pump.",
        "who": "service",
        "level": "major.unlikely"
      },
      {
        "risk": "Glucose checks",
        "strategy": "Check glucose at the times written in the plan (for example before meals, after active play, before rest and whenever {child} looks unwell). The result, the time and what was done are written down and shared with the parents at pick-up. If the reading is not what the plan expects, follow the plan and call the parents.",
        "who": "educator",
        "level": "major.unlikely"
      },
      {
        "risk": "Meals and snacks",
        "strategy": "Meals and snacks are at the times in the plan. The parents give the amount of carbohydrate and any insulin dose in writing. If {child} does not eat the meal, the parents are called before any insulin is given. {child} is never left without access to fast-acting carbohydrate.",
        "who": "educator_parent",
        "level": "major.unlikely"
      },
      {
        "risk": "Food from home, parties and celebrations",
        "strategy": "Talk to the parents before any party, treat or special food, so they can give the carbohydrate count and the dose. Food is not used as a reward or a punishment.",
        "who": "educator_parent",
        "level": "moderate.possible"
      },
      {
        "risk": "Physical activity and outdoor play",
        "strategy": "Check glucose before active play if the plan says so and have fast-acting carbohydrate with the children outdoors. Active play can lower glucose for hours: watch {child} after it, and tell the parents at pick-up.",
        "who": "educator",
        "level": "major.unlikely"
      },
      {
        "risk": "Low glucose (hypo)",
        "strategy": "Follow {child}'s plan. Stop the activity, stay with {child} and never send them alone. Give the fast-acting carbohydrate written in the plan, check again after the time in the plan (usually about 10 to 15 minutes) and repeat if still low, then give a snack if the plan says so. Call the parents. If {child} is drowsy, cannot swallow, is unconscious or has a seizure: give nothing by mouth, lay {child} on their side, call 000, give glucagon only if it is prescribed and you are trained, and call the parents.",
        "who": "educator",
        "level": "major.likely"
      },
      {
        "risk": "High glucose (hyper)",
        "strategy": "Follow {child}'s plan: offer water, allow the toilet and check ketones if the plan says so. Call the parents. Call 000 if {child} vomits, has tummy pain, breathes fast and deeply, is drowsy or confused: these can be signs of diabetic ketoacidosis.",
        "who": "educator",
        "level": "major.unlikely"
      },
      {
        "risk": "Illness",
        "strategy": "A child with diabetes who is unwell can get very high or very low quickly. Call the parents early, check glucose and ketones as the plan says, and do not skip any food or insulin without the parents or the doctor. If {child} vomits, call the parents and, if they cannot be reached, the doctor or 000.",
        "who": "educator_parent",
        "level": "major.unlikely"
      },
      {
        "risk": "Insulin pump, sensor and alarms (only if used)",
        "strategy": "The parents show every educator the alarms of the pump and the sensor, and what to do. Educators do not remove or reprogram the pump. If the pump or the sensor falls off, is damaged or an alarm cannot be solved, call the parents. Protect the pump and the sensor during water play and rough play.",
        "who": "educator_parent",
        "level": "moderate.possible"
      },
      {
        "risk": "Rest time and sleep",
        "strategy": "Check glucose before rest if the plan says so. Watch {child} during rest time and wake them and check glucose if they are pale, sweaty, restless or very hard to wake.",
        "who": "educator",
        "level": "major.unlikely"
      },
      {
        "risk": "Hot weather",
        "strategy": "Keep the insulin, the meter and the glucose gel out of the sun and heat, including in the car. Offer water often and watch for signs of a low or high that can look like tiredness from the heat.",
        "who": "educator",
        "level": "minor.unlikely"
      },
      {
        "risk": "Going on outings: medication unavailable",
        "strategy": "Always have {child}'s plan, the glucose meter or reader, fast-acting carbohydrate, snacks, the insulin and any glucagon in the medical bag with me when leaving the house, with a charged phone. Check them before leaving.",
        "who": "educator",
        "level": "major.unlikely"
      },
      {
        "risk": "Transporting children",
        "strategy": "{child}'s plan and kit travel in the vehicle within reach of the educator, not in the boot and not in the sun.",
        "who": "educator",
        "level": "moderate.possible"
      },
      {
        "risk": "Playgroups, excursions and visits to other services",
        "strategy": "All educators and adults must be made aware of {child}'s condition. Show where the plan and the kit are, and what to do for a low.",
        "who": "educator",
        "level": "major.unlikely"
      },
      {
        "risk": "Changes in the service",
        "strategy": "Before a new activity, a new routine or a change in the menu, check it against this plan and talk to the family when it can affect {child}'s glucose.",
        "who": "educator",
        "level": "moderate.possible"
      },
      {
        "risk": "After a severe low or high, or an emergency",
        "strategy": "Complete the Incident, Injury, Trauma and Illness record as soon as practicable and notify the parents and {service}. {service} reports a serious incident to the regulatory authority when it is required. Review this plan with the parents before {child} returns, and replace the medication that was used.",
        "who": "educator",
        "level": "moderate.possible"
      },
      {
        "risk": "Communication with the family",
        "strategy": "The parents tell the educator in writing on arrival of any low or high overnight and any symptoms that needed treatment in the past 48 hours, and the cause if known. Every conversation about the condition goes through Chat or is written as a note in the History of this plan.",
        "who": "educator_parent",
        "level": "moderate.possible"
      }
    ]
  },
  {
    "key": "epilepsy",
    "name": "Epilepsy minimisation plan",
    "description": "Epilepsy and seizures.",
    "comm": [
      {
        "who": "Educator",
        "will": "Will complete an Incident, Injury, Trauma and Illness form and advise you when your child requires medication."
      },
      {
        "who": "Educator",
        "will": "Will develop a risk minimisation plan in consultation with {child}'s parents."
      },
      {
        "who": "Educator",
        "will": "May enquire about {child}'s health to check if there have been any changes in the condition or treatment."
      },
      {
        "who": "Educator",
        "will": "Acknowledge a copy of the Medical Conditions Policy has been provided and is available in the service."
      },
      {
        "who": "Educator",
        "will": "Advise all new relief educators, volunteers or students about the location of {child}'s Seizure Management Plan, risk minimisation plan and medication as part of their induction."
      },
      {
        "who": "Supervisor",
        "will": "Review {child}'s Seizure Management Plan, risk minimisation plan and communication plan once per year and seek feedback from educators about any issues or concerns they may have about the medical condition."
      },
      {
        "who": "Supervisor",
        "will": "Regularly remind parents of children with health care needs, allergies or diagnosed medical conditions to update their child's medical management plan, risk minimisation information and medication information through emails and newsletters."
      },
      {
        "who": "Supervisor",
        "will": "Update a child's enrolment and medical information as soon as possible after parents update the information."
      },
      {
        "who": "Parents",
        "will": "Advise the nominated supervisor and educators of changes in the Seizure Management Plan or medication as soon as possible after the change, and immediately provide an updated Seizure Management Plan, medication, and medication authorisation (if relevant)."
      },
      {
        "who": "Parents",
        "will": "Provide an updated Seizure Management Plan annually, whenever it is updated or before expiry."
      },
      {
        "who": "Parents",
        "will": "Advise educators in writing on arrival of symptoms requiring medication administration in the past 48 hours and the cause (if known)."
      },
      {
        "who": "Parents",
        "will": "Complete a Medication form (Care > Medication) for the educator to administer any medication."
      },
      {
        "who": "Educator",
        "will": "Will tell you the same day about any seizure: when it started and ended, what it looked like and what was done."
      },
      {
        "who": "Parents",
        "will": "Tell the educator about any seizure in the past 48 hours, any change in the daily medication, a missed dose and any new trigger (poor sleep, fever, illness)."
      }
    ],
    "risks": [
      {
        "risk": "General",
        "strategy": "This plan, with its communication plan and risk minimisation plan, is completed in consultation with the parents and the child's doctor or epilepsy nurse, and signed by the parents, the educator and the coordinator. Link to the medical conditions policy.",
        "who": "service",
        "level": "moderate.possible"
      },
      {
        "risk": "Seizure Management Plan",
        "strategy": "A current plan completed and signed by the child's doctor is attached before care starts. It describes each type of seizure as this child has it, how long it usually lasts, the emergency medication, and when to call 000. It is displayed where educators can see it at once. The parents give an updated plan every year and whenever it changes.",
        "who": "educator",
        "level": "major.unlikely"
      },
      {
        "risk": "Identified triggers and warning signs",
        "strategy": "The known triggers (for example missed medication, poor sleep, fever or illness, excitement, hot weather, flashing lights for some children) and any warning signs before a seizure (an aura, a change in behaviour) are written in this plan. Every educator who looks after {child} knows them and what each type of seizure looks like.",
        "who": "educator",
        "level": "major.unlikely"
      },
      {
        "risk": "Medication: daily and emergency",
        "strategy": "Daily medication is given by the parents at home whenever possible. Emergency medication (for example midazolam) is provided by the parents, labelled with {child}'s name and in date, kept within reach of educators, out of the reach of children and away from heat, and goes wherever {child} goes. A written note close to the plan says where it is.",
        "who": "educator_parent",
        "level": "major.unlikely"
      },
      {
        "risk": "Authorisation to give medication (Regulations 92 to 94)",
        "strategy": "Daily and emergency medication are only given with the written authorisation of the parents and recorded in a Medication form (Only if needed for emergency medication). The emergency exception of Regulation 94 covers anaphylaxis and asthma only: for seizure emergency medication the authorisation must be in place before care starts.",
        "who": "educator",
        "level": "moderate.possible"
      },
      {
        "risk": "Who may give emergency medication",
        "strategy": "Only educators who have been trained for {child} (by the doctor, the epilepsy nurse or an approved course) give the emergency medication, and the service keeps the list. If nobody trained is on duty, the service tells the parents before the day starts and the plan says what happens.",
        "who": "service",
        "level": "major.unlikely"
      },
      {
        "risk": "Training",
        "strategy": "The educator holds current approved first aid, anaphylaxis management and emergency asthma management training (Regulation 136(3)), and seizure first aid and the use of {child}'s emergency medication. The training is repeated every year and when the plan changes.",
        "who": "educator",
        "level": "major.unlikely"
      },
      {
        "risk": "New professionals in contact with {child}",
        "strategy": "Ensure any relief educator, assistant, volunteer or other professional who is in contact with {child} reads this plan, is shown where the plan and the emergency medication are, and signs an acknowledgment document.",
        "who": "educator",
        "level": "major.unlikely"
      },
      {
        "risk": "The medication date is due",
        "strategy": "Check the expiry date of the emergency medication every month. Tell the parents in time to replace it.",
        "who": "educator_parent",
        "level": "major.unlikely"
      },
      {
        "risk": "Medical condition changed and {service} has no information for managing it",
        "strategy": "Check with the family if the situation changes and update all the documentation. Review this plan every 12 months, after any seizure that needed an ambulance or emergency medication, and whenever the doctor changes the plan or the medication.",
        "who": "service",
        "level": "major.unlikely"
      },
      {
        "risk": "Supervision",
        "strategy": "A seizure can happen without warning. {child} is always within sight and hearing of an educator, including in the toilet and when they play out of the room. Educators know where {child} is when the group is split.",
        "who": "educator",
        "level": "major.unlikely"
      },
      {
        "risk": "Water play, bathing and swimming",
        "strategy": "{child} is never in or near water alone. For any water play, bath or pool an adult stays within arm's reach and does nothing else. The parents are told before any water activity.",
        "who": "educator",
        "level": "major.likely"
      },
      {
        "risk": "Climbing, heights and play equipment",
        "strategy": "Climbing and play equipment are used only with an adult close and a soft surface under. Talk to the parents about any activity the doctor does not recommend.",
        "who": "educator",
        "level": "major.unlikely"
      },
      {
        "risk": "Tiredness, rest time and sleep",
        "strategy": "Keep the daily routine, rest time and sleep as regular as possible. Check {child} regularly during rest time by sight and hearing, because seizures can happen in sleep. Tell the parents if {child} slept badly or is very tired.",
        "who": "educator",
        "level": "moderate.possible"
      },
      {
        "risk": "Fever and illness",
        "strategy": "Check the temperature when {child} is unwell or hot. Call the parents early, because fever and illness can bring on a seizure.",
        "who": "educator_parent",
        "level": "moderate.possible"
      },
      {
        "risk": "Hot weather and dehydration",
        "strategy": "Offer water often, keep {child} in the shade and cool, and avoid the hottest part of the day outdoors.",
        "who": "educator",
        "level": "minor.unlikely"
      },
      {
        "risk": "Flashing lights and screens (only if the plan says so)",
        "strategy": "If the doctor says that flashing lights are a trigger: no strobe lights or toys with flashing lights, and a limit to screen time as the plan says.",
        "who": "educator",
        "level": "moderate.possible"
      },
      {
        "risk": "Going on outings: medication unavailable",
        "strategy": "Always have {child}'s plan, the emergency medication, a phone and a timer or watch with me when leaving the house, and check them before leaving. A trained educator goes with {child} on every outing.",
        "who": "educator",
        "level": "major.unlikely"
      },
      {
        "risk": "Transporting children",
        "strategy": "{child}'s plan and emergency medication travel in the vehicle within reach of the educator, not in the boot and not in the sun. If a seizure happens in the vehicle, stop in a safe place, follow the plan and never leave the children alone.",
        "who": "educator",
        "level": "moderate.possible"
      },
      {
        "risk": "Playgroups, excursions and visits to other services",
        "strategy": "All educators and adults must be made aware of {child}'s condition. Show where the plan and the emergency medication are, and what a seizure looks like and what to do.",
        "who": "educator",
        "level": "major.unlikely"
      },
      {
        "risk": "Child having a seizure",
        "strategy": "Stay calm and note the time it starts. Stay with {child}. Protect them from injury: move hazards away and put something soft under the head. Do not hold them down and do not put anything in the mouth. Loosen tight clothing. When the movements stop, or as soon as it is safe, turn {child} onto their side. Give the emergency medication only as written in the plan, by a trained educator. Keep the other children away and calm. Call 000 if the seizure lasts more than 5 minutes (or the time in the plan), if seizures come one after another, if {child} is injured or has trouble breathing or does not wake up, or if it happens in water. Then call the parents.",
        "who": "educator",
        "level": "major.likely"
      },
      {
        "risk": "Seizure in or near water",
        "strategy": "Take {child} out of the water as soon as it is safe, call 000 even if the seizure stopped, and check breathing. Start CPR if {child} is unresponsive and not breathing normally.",
        "who": "educator",
        "level": "major.likely"
      },
      {
        "risk": "After a seizure",
        "strategy": "Stay with {child} until fully awake, keep them on their side if they are drowsy, watch their breathing, and let them rest. Write down the start and end time, what it looked like and what was done. Complete the Incident, Injury, Trauma and Illness record and notify the parents and {service}. {service} reports a serious incident to the regulatory authority when it is required. {child} goes back to play only when the plan says so.",
        "who": "educator",
        "level": "moderate.possible"
      },
      {
        "risk": "The other children",
        "strategy": "After a seizure, explain in simple words what happened and that {child} is well, and reassure any child who was frightened.",
        "who": "educator",
        "level": "minor.unlikely"
      },
      {
        "risk": "Communication with the family",
        "strategy": "The parents tell the educator in writing on arrival of any seizure or missed medication in the past 48 hours, and the cause if known. Every conversation about the condition goes through Chat or is written as a note in the History of this plan.",
        "who": "educator_parent",
        "level": "moderate.possible"
      }
    ]
  },
  {
    "key": "general",
    "name": "General minimisation plan",
    "description": "Any other medical condition (eczema, heart condition, cystic fibrosis…).",
    "comm": [
      {
        "who": "Educator",
        "will": "Will complete an Incident, Injury, Trauma and Illness form and advise you when your child requires medication."
      },
      {
        "who": "Educator",
        "will": "Will develop a risk minimisation plan in consultation with {child}'s parents."
      },
      {
        "who": "Educator",
        "will": "May enquire about {child}'s health to check if there have been any changes in the condition or treatment."
      },
      {
        "who": "Educator",
        "will": "Acknowledge a copy of the Medical Conditions Policy has been provided and is available in the service."
      },
      {
        "who": "Educator",
        "will": "Advise all new relief educators, volunteers or students about the location of {child}'s medical management plan, risk minimisation plan and medication as part of their induction."
      },
      {
        "who": "Supervisor",
        "will": "Review {child}'s medical management plan, risk minimisation plan and communication plan once per year and seek feedback from educators about any issues or concerns they may have about the medical condition."
      },
      {
        "who": "Supervisor",
        "will": "Regularly remind parents of children with health care needs, allergies or diagnosed medical conditions to update their child's medical management plan, risk minimisation information and medication information through emails and newsletters."
      },
      {
        "who": "Supervisor",
        "will": "Update a child's enrolment and medical information as soon as possible after parents update the information."
      },
      {
        "who": "Parents",
        "will": "Advise the nominated supervisor and educators of changes in the medical management plan or medication as soon as possible after the change, and immediately provide an updated medical management plan, medication, and medication authorisation (if relevant)."
      },
      {
        "who": "Parents",
        "will": "Provide an updated medical management plan annually, whenever it is updated or before expiry."
      },
      {
        "who": "Parents",
        "will": "Advise educators in writing on arrival of symptoms requiring medication administration in the past 48 hours and the cause (if known)."
      },
      {
        "who": "Parents",
        "will": "Complete a Medication form (Care > Medication) for the educator to administer any medication."
      },
      {
        "who": "Educator",
        "will": "Will tell you the same day about any symptom, emergency or use of medication for {child}'s condition."
      }
    ],
    "risks": [
      {
        "risk": "General",
        "strategy": "This plan, with its communication plan and risk minimisation plan, is completed in consultation with the parents and signed by the parents, the educator and the coordinator. Link to the medical conditions policy.",
        "who": "service",
        "level": "moderate.possible"
      },
      {
        "risk": "Medical management plan",
        "strategy": "A current medical management plan completed and signed by the child's doctor is in this plan before care starts. It is displayed in the service where educators can see it at once and is not locked away. The parents give an updated plan every year, whenever it changes, or before it expires.",
        "who": "educator_parent",
        "level": "major.unlikely"
      },
      {
        "risk": "Identified triggers and signs",
        "strategy": "Ensure that all required documentation is completed before care starts. The known triggers, the early signs of a problem and what each one needs are written in this plan, and every educator who looks after {child} knows them.",
        "who": "educator",
        "level": "major.unlikely"
      },
      {
        "risk": "Medication and equipment",
        "strategy": "Medication and any equipment {child} needs are provided by the parents, labelled with {child}'s name and in date. They are kept where educators can reach them at once and out of the reach of children. A written note close to the medical management plan says where they are. The expiry dates are checked every month.",
        "who": "educator_parent",
        "level": "major.unlikely"
      },
      {
        "risk": "Authorisation to give medication (Regulations 92 to 94)",
        "strategy": "Medication is only given with the written authorisation of the parents and recorded in a Medication form. In an anaphylaxis or asthma emergency it can be given without authorisation (Regulation 94): the parents and the service are told as soon as possible.",
        "who": "educator",
        "level": "moderate.possible"
      },
      {
        "risk": "New professionals in contact with {child}",
        "strategy": "Ensure any relief educator, assistant, volunteer or any other professional who is in contact with {child} reads the medical condition plan, is shown where the plan, the medication and the equipment are, and signs an acknowledgment document.",
        "who": "educator",
        "level": "major.unlikely"
      },
      {
        "risk": "The medication date is due",
        "strategy": "Check the medication quarterly.",
        "who": "educator_parent",
        "level": "moderate.possible"
      },
      {
        "risk": "Medical condition changed and {service} has no information for managing it",
        "strategy": "Check with the family if the situation changes and update all the documentation. Review this plan every 12 months, after any emergency or incident, and whenever the doctor changes the plan or the medication.",
        "who": "service",
        "level": "major.unlikely"
      },
      {
        "risk": "Changes in the service",
        "strategy": "Before a new child starts, a new activity, product or food is used, or the routine changes, check it against this plan and talk to the family when it can affect {child}.",
        "who": "educator",
        "level": "moderate.possible"
      },
      {
        "risk": "Training",
        "strategy": "The educator holds current approved first aid, anaphylaxis management and emergency asthma management training (Regulation 136(3)), and any training the doctor or the plan asks for this condition.",
        "who": "educator",
        "level": "major.unlikely"
      },
      {
        "risk": "Going on outings: medication unavailable",
        "strategy": "Always have {child}'s medical action plan, the medication, any equipment and a charged phone with me when leaving the house, and check them before leaving.",
        "who": "educator",
        "level": "major.unlikely"
      },
      {
        "risk": "Playgroups, excursions and visits to other services",
        "strategy": "All educators and adults must be made aware of {child}'s medical condition to avoid raising any triggers. Indicate where the medical plan plan and medication are.",
        "who": "educator",
        "level": "moderate.possible"
      },
      {
        "risk": "Activities and routine",
        "strategy": "Check the daily routine, the activities and the rest and meal times against the plan, and adapt them when they can trigger a problem for {child}. Talk to the parents about any activity you are unsure about.",
        "who": "educator",
        "level": "moderate.possible"
      },
      {
        "risk": "Emergency: signs of a serious problem",
        "strategy": "Follow {child}'s medical action plan. If the plan is not clear or {child} does not improve, phone an ambulance (000), then phone the parents and {service}. Start first aid, including CPR if {child} is unresponsive and not breathing normally.",
        "who": "educator",
        "level": "major.likely"
      },
      {
        "risk": "After an emergency",
        "strategy": "Complete the Incident, Injury, Trauma and Illness record as soon as practicable and notify the parents and {service}. {service} reports a serious incident to the regulatory authority when it is required. The plan is reviewed with the parents before {child} returns, and the medication that was used is replaced.",
        "who": "service",
        "level": "moderate.possible"
      },
      {
        "risk": "Communication with the family",
        "strategy": "The parents tell the educator in writing on arrival of any symptoms that needed medication in the past 48 hours and the cause, if known. Every conversation about the condition goes through Chat or is written as a note in the History of this plan.",
        "who": "educator_parent",
        "level": "moderate.possible"
      }
    ]
  }
];
