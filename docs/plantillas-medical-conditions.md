# Plantillas de Medical Condition (borrador de contenido)

**Estado: Opción** (propuesta de Claude como experto en condiciones médicas, 16/12/2026). Pendiente de que Irene las revise. Texto visible de la app en inglés; este documento, en español. No es un `base-`: es el contenido; las decisiones están en `base-medical-condition.md`.

## Cómo está hecho
- **Cinco plantillas**: Allergy, Asthma, Diabetes, Epilepsy y General. Cada una lleva su **communication plan** y su **tabla de riesgos** (Risk, Strategy, Who). Cada una es completa: el servicio edita cada una una vez (Irene, 16/12/2026).
- **Allergy, Asthma y General** salen de las de `riskcare` (las que ya funcionaban, 09/11/2026), con cambios: "pack" pasa a "plan" (en NQSphere el plan lo incluye todo), la firma es de padre, educadora y coordinadora, los mensajes van por Chat o una nota en History (ya no hay historial de comunicaciones), y los pasos de Medication apuntan al formulario de Medication. **Diabetes y Epilepsy son nuevas** (en `riskcare` solo había texto propuesto, nunca publicado).
- **Nivel de riesgo (Irene, 19/12/2026: las plantillas llevan nivel de partida)**: cada fila lleva un nivel de la matriz ACECQA (Low, Moderate, High, Critical). Es el nivel **si la estrategia no se cumple**: indica la prioridad, no el riesgo que queda tras aplicarla. Es un punto de partida: en el plan se cambia con la matriz según el niño. Se guarda como consecuencia y probabilidad: Low = Minor y Unlikely, Moderate = Moderate y Possible, High = Major y Unlikely, Critical = Major y Likely.
- **Quién**: Educator, Parent, Service o "Educator / Parent". Se pueden cambiar en el plan.
- `{child}` y `{service}` se sustituyen al crear el plan.
- **Importante**: el plan que firma el médico del niño manda siempre. Las plantillas no llevan dosis. Revisión clínica pendiente: Irene o una enfermera, antes de publicar.
- Referencias: Education and Care Services National Regulations (reglas 90 a 94 y 136), ASCIA, Asthma Australia, Diabetes Australia, Epilepsy Australia.
- Siguientes plantillas, si las quieres: Eczema y piel, Cystic fibrosis, Heart condition, Febrile seizures, Anaemia/sickle cell. Hoy caben en General.

## Communication plan: lo que comparten todas
Doce líneas de `riskcare` (Educator 5, Supervisor 3, Parents 4). Se copian enteras en cada plantilla, cambiando el nombre del plan (ASCIA Action Plan, Asthma Action Plan, Diabetes Management Plan, Seizure Management Plan, medical management plan). Se ve en el editor de cada plantilla (`#template` del boceto).

| Who | Will |
|---|---|
| Educator | Will complete an Incident, Injury, Trauma and Illness form and advise you when your child requires medication. |
| Educator | Will develop a risk minimisation plan in consultation with {child}'s parents. |
| Educator | May enquire about {child}'s health to check if there have been any changes in the condition or treatment. |
| Educator | Acknowledge a copy of the Medical Conditions Policy has been provided and is available in the service. |
| Educator | Advise all new relief educators, volunteers or students about the location of {child}'s {plan}, risk minimisation plan and medication as part of their induction. |
| Supervisor | Review {child}'s {plan}, risk minimisation plan and communication plan once per year and seek feedback from educators about any issues or concerns they may have about the medical condition. |
| Supervisor | Regularly remind parents of children with health care needs, allergies or diagnosed medical conditions to update their child's medical management plan, risk minimisation information and medication information through emails and newsletters. |
| Supervisor | Update a child's enrolment and medical information as soon as possible after parents update the information. |
| Parents | Advise the nominated supervisor and educators of changes in the {plan} or medication as soon as possible after the change, and immediately provide an updated {plan}, medication, and medication authorisation (if relevant). |
| Parents | Provide an updated {plan} annually, whenever it is updated or before expiry. |
| Parents | Advise educators in writing on arrival of symptoms requiring medication administration in the past 48 hours and the cause (if known). |
| Parents | Complete a Medication form (Care > Medication) for the educator to administer any medication. |

## Allergy · 29 filas · 15 líneas de comunicación
**Para qué sirve** (lo ve quien elige la plantilla): Food, insect and other allergies with a risk of anaphylaxis.

**Communication plan**: las 12 líneas de arriba con "ASCIA Action Plan", más:

| Who | Will |
|---|---|
| Educator | Will tell you the same day if any food or product that contains {child}'s allergen was brought into the service or used in an activity. |
| Supervisor | Remind the families of the other children, regularly, which foods must not be brought to the service. |
| Parents | Tell the educator about any new allergy, any reaction at home and any change of the adrenaline auto-injector (brand or dose). |

**Risk minimisation plan**

| # | Risk | Strategy | Who |
|---|---|---|---|
| 1 | General | This plan, with its communication plan and risk minimisation plan, is completed in consultation with the parents and signed by the parents, the educator and the coordinator. Link to the medical conditions policy. | Service | Moderate |
| 2 | Medical management plan | A current medical management plan (for example the ASCIA Action Plan for Anaphylaxis) completed and signed by the child's doctor is in this plan before care starts. It is displayed in the service where educators can see it at once (with the child's photo, where the parents agree) and is not locked away. The parents give an updated plan every year, whenever it changes, or before it expires. | Educator / Parent | High |
| 3 | Identified triggers | Ensure that all required documentation is completed before care starts. The known triggers and the reaction each one can cause are written in this plan and every educator who looks after {child} knows them. | Educator | High |
| 4 | Medication: adrenaline auto-injector and other medication | Medication is provided by the parents, in its original labelled container with the child's name and in date. It is kept where it can be reached at once by educators and out of the reach of children, away from heat and light (not in the fridge). A written note close to the medical management plan says where it is. The expiry date is checked every month and the parents are asked for a new one before it expires. | Educator / Parent | Critical |
| 5 | Authorisation to give medication (Regulations 92 to 94) | Medication is only given with the written authorisation of the parents and recorded in a Medication form. In an anaphylaxis or asthma emergency it can be given without authorisation (Regulation 94): the parents and the service are told as soon as possible. | Educator | Moderate |
| 6 | New professionals in contact with {child} | Ensure any relief educator, assistant, volunteer or any other professional who is in contact with {child} reads the medical condition plan, is shown where the plan and the medication are, and signs an acknowledgment document. | Educator | High |
| 7 | The medication date is due | Check the medication quarterly. | Educator / Parent | High |
| 8 | Medical condition changed and {service} has no information for managing it | Check with the family if the situation changes and update all the documentation. Review this plan every 12 months, after any reaction or incident, and whenever the doctor changes the plan or the medication. | Service | High |
| 9 | Changes in the service | Before a new child starts, a new food or product is used, a pet is brought in, or the routine or the menu changes, check it against this plan and talk to the family when it can affect {child}. | Educator | High |
| 10 | Training | The educator holds current approved first aid, anaphylaxis management and emergency asthma management training (Regulation 136(3)). Allergy awareness training is repeated at least every two years. | Educator | High |
| 11 | Going on outings: medication unavailable | Always have {child}'s medical action plan, the medication and a charged phone with me when leaving the house, and check them before leaving. | Educator | Critical |
| 12 | Transporting children | {child}'s action plan and medication travel in the vehicle within reach of the educator, not in the boot. No food that contains the allergen is eaten in the vehicle. | Educator | High |
| 13 | Playgroups, excursions and visits to other services | All educators and adults must be made aware of {child}'s medical condition to avoid raising any triggers. Indicate where the medical plan plan and medication are. Make others aware of the risk of cross-contamination during food storage, preparation and serving. Check {child}'s plate before serving. Do not share straws, cups, cutlery and other food utensils. If possible, bring food you know is safe. | Educator | High |
| 14 | Food provided by the family | Food and drinks brought from home are labelled with {child}'s name, kept separate and checked with the parents. {child} only eats food provided or approved by the parents. | Educator / Parent | High |
| 15 | Food brought by other families | The families of the other children are told which foods must not be brought (including products that may contain the allergen) and are reminded regularly, for example through emails and newsletters. | Service | High |
| 16 | Accidental contact with allergens: preparing and serving meals | Always read the food label, even if the product has been bought and eaten safely before, including "may contain" statements. If there is no label and you cannot get clear information, the food will not be served. Call the manufacturer if you are unsure. Use separate cutting boards, cutlery and utensils, and plates of a different colour for {child}. Keep known allergen information cards on the front of the fridge. | Educator | High |
| 17 | Accidental contact with allergens: during meals | {child} sits on a side of the table next to the educator. Children are taught not to share food. Close supervision 100% at mealtime. Educate and communicate to the other children that {child} can not eat certain foods or it will make them sick or itchy. | Educator | High |
| 18 | Before and after meals | Wash {child}'s hands before and after meals and the hands of the other children after they eat. Make sure there are no food scraps left on the table or floor. After each meal, wipe the table, the floor and the high chairs. {child} waits until the table is clean before leaving the seat. | Educator | Moderate |
| 19 | Isolating food allergen products at the premises | All food that contains the allergen is stored out of the reach of children, in its original packaging and apart from the rest of the food. | Educator | Moderate |
| 20 | Accidental contact with allergens: cooking activities | No activities using the allergen or products that contain it. Read all labels, including "may contain" statements, before use. | Educator | High |
| 21 | Accidental contact with allergens: science, art, craft and sensory play | Avoid activities with known allergens. Read the labels of other products for traces (for example play dough, paints, pasta, rice or egg cartons). Ensure containers used by children at risk of anaphylaxis do not contain allergens. Face painting and similar activities are discussed with the parents first, as the products may contain food allergens. | Educator | High |
| 22 | Parties, birthday celebrations and food rewards | Discuss with the parents in advance. {child} eats only food provided or approved by the parents. Food is not used as a reward. | Educator | High |
| 23 | Bottles, lunch box and personal items | {child}'s bottle, lunch box and personal items are labelled and kept separate from the rest. {child} learns, as far as their age allows, where the bottle is kept and to tell an adult if they feel unwell. | Educator | Moderate |
| 24 | Changing nappies and applying sunscreen | Check the ingredients of all creams, sunscreen and skin products for the allergen (including other names for it) before use. | Educator | Low |
| 25 | Insect stings (only if the allergy is to insect venom) | Keep the outdoor area free of hives, nests and fallen fruit. Children wear shoes outdoors. Take the medication to the outdoor area. | Educator | High |
| 26 | Mild to moderate allergic reaction | Stay with {child}, call for help and locate the medication. Follow the medical action plan (for example give the antihistamine as written in it), phone the parents and watch closely for signs that the reaction is getting worse. If any sign of anaphylaxis appears, follow the anaphylaxis steps. | Educator | High |
| 27 | Anaphylaxis | Signs: difficult or noisy breathing, swelling of the tongue, swelling or tightness in the throat, wheeze or persistent cough, difficulty talking or hoarse voice, persistent dizziness or collapse, pale and floppy. Follow {child}'s action plan: 1. Lay {child} flat; do not allow them to stand or walk. 2. Give the adrenaline auto-injector. If in doubt, give it. 3. Phone an ambulance (000). 4. Phone the parents. 5. Give further adrenaline if there is no response after 5 minutes. 6. Start CPR if {child} is unresponsive and not breathing normally. | Educator | Critical |
| 28 | After a reaction or an emergency | Complete the Incident, Injury, Trauma and Illness record as soon as practicable and notify the parents and {service}. {service} reports a serious incident to the regulatory authority when it is required. The plan is reviewed with the parents before {child} returns, and the medication that was used is replaced. | Service | Moderate |
| 29 | Communication with the family | The parents tell the educator in writing on arrival of any symptoms that needed medication in the past 48 hours and the cause, if known. Every conversation about the condition goes through Chat or is written as a note in the History of this plan. | Educator / Parent | Moderate |

## Asthma · 28 filas · 14 líneas de comunicación
**Para qué sirve** (lo ve quien elige la plantilla): Asthma and other breathing conditions.

**Communication plan**: las 12 líneas de arriba con "Asthma Action Plan", más:

| Who | Will |
|---|---|
| Educator | Will tell you the same day if {child} needed the reliever, and how many puffs. |
| Parents | Tell the educator about a night cough, a recent attack or a visit to the doctor or hospital, and any change in the reliever or the preventer. |

**Risk minimisation plan**

| # | Risk | Strategy | Who |
|---|---|---|---|
| 1 | General | This plan, with its communication plan and risk minimisation plan, is completed in consultation with the parents and signed by the parents, the educator and the coordinator. Link to the medical conditions policy. | Service | Moderate |
| 2 | Asthma Action Plan | A current Asthma Action Plan completed and signed by the child's doctor is in this plan before care starts. It is displayed in the service where educators can see it at once and is not locked away. The parents give an updated plan every year, whenever it changes (for example after a hospital visit or a change of medication), or before it expires. | Educator / Parent | High |
| 3 | Identified triggers | Ensure that all required documentation is completed before care starts. The known triggers are written in this plan and every educator who looks after {child} knows them. The asthma action plan is completed by a health care professional and displayed in the service. | Educator | High |
| 4 | Medication: reliever, spacer and preventer | The reliever puffer and the spacer (with a mask if {child} needs one) are provided by the parents, labelled with {child}'s name and in date. The puffer is stored in {child}'s medication bag in the service, within reach of educators and out of the reach of children. A written note close to the Asthma Action Plan says where it is. The expiry date and the dose counter are checked every month. Any preventer medication given in care follows the written authorisation of the parents. | Educator / Parent | Critical |
| 5 | Authorisation to give medication (Regulations 92 to 94) | Medication is only given with the written authorisation of the parents and recorded in a Medication form. In an asthma emergency it can be given without authorisation (Regulation 94): the parents and the service are told as soon as possible. | Educator | Moderate |
| 6 | Cleaning the spacer | {child}'s spacer is not shared. It is washed in warm water with a little detergent about once a week, left to air dry without rubbing, and replaced when it is cracked or worn. | Educator / Parent | Low |
| 7 | New professionals in contact with the child | Ensure any relief educator, assistant, volunteer or any other professional who is in contact with {child} reads the medical condition plan, is shown where the Asthma Action Plan and the medication are, and signs an acknowledgment document. | Educator | High |
| 8 | The medication date is due | Check the medication quarterly. | Educator / Parent | High |
| 9 | Medical condition changed and {service} has no information for managing it | Check with the families if the situation has changed and update all the documentation. Review this plan every 12 months, after any asthma attack that needed an ambulance, and whenever the doctor changes the plan or the medication. | Service | High |
| 10 | Training | The educator holds current approved first aid and emergency asthma management training (Regulation 136(3)). Educators know the early warning signs of asthma: cough, wheeze, shortness of breath, tight chest, fast breathing or a child who stops playing. | Educator | High |
| 11 | Going on outings: medication unavailable | Always have {child}'s Asthma Action Plan, the reliever puffer and the spacer in the medical bag with me when leaving the house, together with a charged phone. Check them before leaving and avoid places with heavy smoke, freshly cut grass or a lot of pollen on bad days. | Educator | Critical |
| 12 | Transporting children | {child}'s Asthma Action Plan, reliever puffer and spacer travel in the vehicle within reach of the educator, not in the boot. No smoking in the vehicle at any time. | Educator | High |
| 13 | Playgroups | If excursions are made to other FDC or playgroups, all the educators must be aware of the medical condition of {child}, to avoid any asthma triggers. | Educator | Moderate |
| 14 | Physical activity | Follow the Asthma Action Plan about using the reliever before exercise. Warm up before active play and allow {child} to rest when needed. Monitor {child}'s coughing and breathing and make sure they are not wheezing. | Educator | Moderate |
| 15 | Colds, flu and other respiratory infections | Monitor {child}'s coughing and breathing during the winter flu season and when any virus is going around. Encourage hand washing for everybody. Contact the parents if symptoms appear, and ask them to talk to the doctor about the plan. | Educator / Parent | Moderate |
| 16 | Rest time and sleep | Keep the reliever puffer and the spacer within reach during rest time. Check {child} regularly and watch for night-time cough, noisy breathing or wheeze. | Educator | Moderate |
| 17 | Smoke, bushfire smoke and air pollution | No smoking in the premises, the garden or the vehicle. On days with a lot of smoke or poor air quality, keep the windows closed and play indoors. Close the windows if there is a lot of smoke or air pollutants outside. | Educator | High |
| 18 | Thunderstorm asthma and pollen season | In the pollen season and before or during a thunderstorm, check the weather and air alerts, keep {child} indoors with the windows closed and the plan and the reliever close. | Educator | High |
| 19 | Dust, mould and strong smells | Keep the care area clean and dry, ventilate it, and vacuum and dust when the children are not there. Avoid aerosol sprays, air fresheners, strong perfumes and fumes. Use cleaning products when {child} is not present and rinse surfaces well. | Educator | Moderate |
| 20 | Child having an asthma attack | Follow {child}'s Asthma Action Plan. If there is none or it is not clear, follow Asthma First Aid: sit {child} upright and stay with them, give 4 separate puffs of the reliever through the spacer, one puff at a time with 4 breaths after each puff, wait 4 minutes, and if there is no improvement give 4 more puffs. Call an ambulance on 000 if {child} needs a reliever more than every half an hour, has blue lips, has difficulty speaking, is frightened or exhausted, or does not improve. Then call the parents and {service} for advice. | Educator | Critical |
| 21 | After an asthma attack | Complete the Incident, Injury, Trauma and Illness record once the event has been addressed and notify the parents and {service}. {service} reports a serious incident to the regulatory authority when it is required. Ask the parents to review the Asthma Action Plan with the doctor and replace the medication that was used. | Service | Moderate |
| 22 | Child's unidentified triggers: exposure to smoke and air pollutants | If {child} reacts to this unidentified trigger: close windows if there is a lot of smoke or air pollutants outside. Wash your hands and the child's hands and face. Change the child's clothes. Contact the parents or guardians. Ask for this plan to be reviewed. | Educator | Moderate |
| 23 | Child's unidentified triggers: winter flu season and the underlying virus | If {child} reacts to this unidentified trigger: monitor the child's coughing and breathing and ensure they are not wheezing. Contact the parents or guardians. Ask for this plan to be reviewed. | Educator | Moderate |
| 24 | Child's unidentified triggers: exposure to dust and pollens | If {child} reacts to this unidentified trigger: move to an indoor area without plants and with closed windows. Wash your hands and the child's hands and face. Change the child's clothes. Contact the parents or guardians. Ask for this plan to be reviewed. | Educator | Moderate |
| 25 | Child's unidentified triggers: exposure to cold temperature | If {child} reacts to this unidentified trigger: go to a warm indoor area and make sure the child wears warm clothes. Contact the parents or guardians. Ask for this plan to be reviewed. | Educator | Low |
| 26 | Child's unidentified triggers: exposure to animals | If {child} reacts to this unidentified trigger: remove the animal to another area. Wash your hands and the child's hands and face. Change the child's clothes. Contact the parents or guardians. Ask for this plan to be reviewed. | Educator | Low |
| 27 | Child's unidentified triggers: physical activity causing an asthma attack | If {child} reacts to this unidentified trigger: monitor the child's coughing and breathing and ensure they are not wheezing. Contact the parents or guardians. Ask for this plan to be reviewed. | Educator | Moderate |
| 28 | Communication with the family | The parents tell the educator in writing on arrival of any symptoms that needed medication in the past 48 hours and the cause, if known. Every conversation about the condition goes through Chat or is written as a note in the History of this plan. | Educator / Parent | Moderate |

## Diabetes · 26 filas · 15 líneas de comunicación
**Para qué sirve** (lo ve quien elige la plantilla): Type 1 diabetes.

**Communication plan**: las 12 líneas de arriba con "Diabetes Management Plan", más:

| Who | Will |
|---|---|
| Educator | Will write down every glucose check and every low or high, and tell you at pick-up. |
| Parents | Tell the educator at drop-off about any low or high overnight, the morning reading if the plan asks for it, and any change in the insulin, the pump or the sensor. |
| Parents | Show every educator how the pump and the sensor alarms sound and what to do, before care starts. |

**Risk minimisation plan**

| # | Risk | Strategy | Who |
|---|---|---|---|
| 1 | General | This plan, with its communication plan and risk minimisation plan, is completed in consultation with the parents and the child's diabetes team, and signed by the parents, the educator and the coordinator. Link to the medical conditions policy. | Service | Moderate |
| 2 | Diabetes Management Plan | A current plan completed and signed by the child's doctor or diabetes team is attached before care starts. It says the glucose targets, when to check, what to do for a low and a high, who gives insulin, and when to call 000. It is displayed where educators can see it at once. The parents give an updated plan every year and whenever the insulin, the pump or the targets change. | Educator | High |
| 3 | Identified triggers and signs | The signs of a low (pale, shaky, sweaty, hungry, grumpy, headache, drowsy, confused) and of a high (very thirsty, passing urine often, tired, tummy pain, nausea) are written in this plan, as this child shows them. Every educator who looks after {child} knows them. Young children often cannot say how they feel: a sudden change in behaviour is checked. | Educator | High |
| 4 | Medication and equipment | Insulin (pen or pump), glucose meter and strips or sensor reader, fast-acting carbohydrate (glucose gel, jelly beans or juice), snacks, ketone strips and glucagon if the doctor has prescribed it are provided by the parents, labelled with {child}'s name and in date. They are kept where educators can reach them at once and out of the reach of children. Insulin is kept away from heat and sunlight, and spare unopened insulin in the fridge. A written note close to the plan says where everything is. | Educator / Parent | High |
| 5 | Authorisation to give medication (Regulations 92 to 94) | Insulin, glucagon and any other medication are only given with the written authorisation of the parents and recorded in a Medication form. The emergency exception of Regulation 94 covers anaphylaxis and asthma only: for a severe low, the authorisation for glucagon must be in place before care starts. | Educator | Moderate |
| 6 | Who gives insulin and checks glucose | Only the person named in the plan gives or changes insulin (the parent, the child's own carer or an educator trained and authorised in writing by the doctor). Educators never change pump settings. If nobody trained is on duty, the service tells the parents before the day starts and the plan says what happens. | Service | High |
| 7 | Training | The educator holds current approved first aid, anaphylaxis management and emergency asthma management training (Regulation 136(3)), and has been shown by the parents or the diabetes team how to check glucose, treat a low and use the equipment of this child. The training is repeated every year or when the equipment changes. | Educator | High |
| 8 | New professionals in contact with {child} | Ensure any relief educator, assistant, volunteer or other professional who is in contact with {child} reads this plan, is shown where the plan, the medication and the kit are, and signs an acknowledgment document. | Educator | High |
| 9 | The medication or equipment date is due | Check the expiry dates of the insulin, the strips, the ketone strips, the glucose gel and the glucagon every month, and the battery of the meter or the reader. Tell the parents in time to replace them. | Educator / Parent | Moderate |
| 10 | Medical condition changed and {service} has no information for managing it | Check with the family if the situation changes and update all the documentation. Review this plan every 12 months, after any severe low or high, and whenever the doctor changes the plan, the insulin or the pump. | Service | High |
| 11 | Glucose checks | Check glucose at the times written in the plan (for example before meals, after active play, before rest and whenever {child} looks unwell). The result, the time and what was done are written down and shared with the parents at pick-up. If the reading is not what the plan expects, follow the plan and call the parents. | Educator | High |
| 12 | Meals and snacks | Meals and snacks are at the times in the plan. The parents give the amount of carbohydrate and any insulin dose in writing. If {child} does not eat the meal, the parents are called before any insulin is given. {child} is never left without access to fast-acting carbohydrate. | Educator / Parent | High |
| 13 | Food from home, parties and celebrations | Talk to the parents before any party, treat or special food, so they can give the carbohydrate count and the dose. Food is not used as a reward or a punishment. | Educator / Parent | Moderate |
| 14 | Physical activity and outdoor play | Check glucose before active play if the plan says so and have fast-acting carbohydrate with the children outdoors. Active play can lower glucose for hours: watch {child} after it, and tell the parents at pick-up. | Educator | High |
| 15 | Low glucose (hypo) | Follow {child}'s plan. Stop the activity, stay with {child} and never send them alone. Give the fast-acting carbohydrate written in the plan, check again after the time in the plan (usually about 10 to 15 minutes) and repeat if still low, then give a snack if the plan says so. Call the parents. If {child} is drowsy, cannot swallow, is unconscious or has a seizure: give nothing by mouth, lay {child} on their side, call 000, give glucagon only if it is prescribed and you are trained, and call the parents. | Educator | Critical |
| 16 | High glucose (hyper) | Follow {child}'s plan: offer water, allow the toilet and check ketones if the plan says so. Call the parents. Call 000 if {child} vomits, has tummy pain, breathes fast and deeply, is drowsy or confused: these can be signs of diabetic ketoacidosis. | Educator | High |
| 17 | Illness | A child with diabetes who is unwell can get very high or very low quickly. Call the parents early, check glucose and ketones as the plan says, and do not skip any food or insulin without the parents or the doctor. If {child} vomits, call the parents and, if they cannot be reached, the doctor or 000. | Educator / Parent | High |
| 18 | Insulin pump, sensor and alarms (only if used) | The parents show every educator the alarms of the pump and the sensor, and what to do. Educators do not remove or reprogram the pump. If the pump or the sensor falls off, is damaged or an alarm cannot be solved, call the parents. Protect the pump and the sensor during water play and rough play. | Educator / Parent | Moderate |
| 19 | Rest time and sleep | Check glucose before rest if the plan says so. Watch {child} during rest time and wake them and check glucose if they are pale, sweaty, restless or very hard to wake. | Educator | High |
| 20 | Hot weather | Keep the insulin, the meter and the glucose gel out of the sun and heat, including in the car. Offer water often and watch for signs of a low or high that can look like tiredness from the heat. | Educator | Low |
| 21 | Going on outings: medication unavailable | Always have {child}'s plan, the glucose meter or reader, fast-acting carbohydrate, snacks, the insulin and any glucagon in the medical bag with me when leaving the house, with a charged phone. Check them before leaving. | Educator | High |
| 22 | Transporting children | {child}'s plan and kit travel in the vehicle within reach of the educator, not in the boot and not in the sun. | Educator | Moderate |
| 23 | Playgroups, excursions and visits to other services | All educators and adults must be made aware of {child}'s condition. Show where the plan and the kit are, and what to do for a low. | Educator | High |
| 24 | Changes in the service | Before a new activity, a new routine or a change in the menu, check it against this plan and talk to the family when it can affect {child}'s glucose. | Educator | Moderate |
| 25 | After a severe low or high, or an emergency | Complete the Incident, Injury, Trauma and Illness record as soon as practicable and notify the parents and {service}. {service} reports a serious incident to the regulatory authority when it is required. Review this plan with the parents before {child} returns, and replace the medication that was used. | Educator | Moderate |
| 26 | Communication with the family | The parents tell the educator in writing on arrival of any low or high overnight and any symptoms that needed treatment in the past 48 hours, and the cause if known. Every conversation about the condition goes through Chat or is written as a note in the History of this plan. | Educator / Parent | Moderate |

## Epilepsy · 25 filas · 14 líneas de comunicación
**Para qué sirve** (lo ve quien elige la plantilla): Epilepsy and seizures.

**Communication plan**: las 12 líneas de arriba con "Seizure Management Plan", más:

| Who | Will |
|---|---|
| Educator | Will tell you the same day about any seizure: when it started and ended, what it looked like and what was done. |
| Parents | Tell the educator about any seizure in the past 48 hours, any change in the daily medication, a missed dose and any new trigger (poor sleep, fever, illness). |

**Risk minimisation plan**

| # | Risk | Strategy | Who |
|---|---|---|---|
| 1 | General | This plan, with its communication plan and risk minimisation plan, is completed in consultation with the parents and the child's doctor or epilepsy nurse, and signed by the parents, the educator and the coordinator. Link to the medical conditions policy. | Service | Moderate |
| 2 | Seizure Management Plan | A current plan completed and signed by the child's doctor is attached before care starts. It describes each type of seizure as this child has it, how long it usually lasts, the emergency medication, and when to call 000. It is displayed where educators can see it at once. The parents give an updated plan every year and whenever it changes. | Educator | High |
| 3 | Identified triggers and warning signs | The known triggers (for example missed medication, poor sleep, fever or illness, excitement, hot weather, flashing lights for some children) and any warning signs before a seizure (an aura, a change in behaviour) are written in this plan. Every educator who looks after {child} knows them and what each type of seizure looks like. | Educator | High |
| 4 | Medication: daily and emergency | Daily medication is given by the parents at home whenever possible. Emergency medication (for example midazolam) is provided by the parents, labelled with {child}'s name and in date, kept within reach of educators, out of the reach of children and away from heat, and goes wherever {child} goes. A written note close to the plan says where it is. | Educator / Parent | High |
| 5 | Authorisation to give medication (Regulations 92 to 94) | Daily and emergency medication are only given with the written authorisation of the parents and recorded in a Medication form (Only if needed for emergency medication). The emergency exception of Regulation 94 covers anaphylaxis and asthma only: for seizure emergency medication the authorisation must be in place before care starts. | Educator | Moderate |
| 6 | Who may give emergency medication | Only educators who have been trained for {child} (by the doctor, the epilepsy nurse or an approved course) give the emergency medication, and the service keeps the list. If nobody trained is on duty, the service tells the parents before the day starts and the plan says what happens. | Service | High |
| 7 | Training | The educator holds current approved first aid, anaphylaxis management and emergency asthma management training (Regulation 136(3)), and seizure first aid and the use of {child}'s emergency medication. The training is repeated every year and when the plan changes. | Educator | High |
| 8 | New professionals in contact with {child} | Ensure any relief educator, assistant, volunteer or other professional who is in contact with {child} reads this plan, is shown where the plan and the emergency medication are, and signs an acknowledgment document. | Educator | High |
| 9 | The medication date is due | Check the expiry date of the emergency medication every month. Tell the parents in time to replace it. | Educator / Parent | High |
| 10 | Medical condition changed and {service} has no information for managing it | Check with the family if the situation changes and update all the documentation. Review this plan every 12 months, after any seizure that needed an ambulance or emergency medication, and whenever the doctor changes the plan or the medication. | Service | High |
| 11 | Supervision | A seizure can happen without warning. {child} is always within sight and hearing of an educator, including in the toilet and when they play out of the room. Educators know where {child} is when the group is split. | Educator | High |
| 12 | Water play, bathing and swimming | {child} is never in or near water alone. For any water play, bath or pool an adult stays within arm's reach and does nothing else. The parents are told before any water activity. | Educator | Critical |
| 13 | Climbing, heights and play equipment | Climbing and play equipment are used only with an adult close and a soft surface under. Talk to the parents about any activity the doctor does not recommend. | Educator | High |
| 14 | Tiredness, rest time and sleep | Keep the daily routine, rest time and sleep as regular as possible. Check {child} regularly during rest time by sight and hearing, because seizures can happen in sleep. Tell the parents if {child} slept badly or is very tired. | Educator | Moderate |
| 15 | Fever and illness | Check the temperature when {child} is unwell or hot. Call the parents early, because fever and illness can bring on a seizure. | Educator / Parent | Moderate |
| 16 | Hot weather and dehydration | Offer water often, keep {child} in the shade and cool, and avoid the hottest part of the day outdoors. | Educator | Low |
| 17 | Flashing lights and screens (only if the plan says so) | If the doctor says that flashing lights are a trigger: no strobe lights or toys with flashing lights, and a limit to screen time as the plan says. | Educator | Moderate |
| 18 | Going on outings: medication unavailable | Always have {child}'s plan, the emergency medication, a phone and a timer or watch with me when leaving the house, and check them before leaving. A trained educator goes with {child} on every outing. | Educator | High |
| 19 | Transporting children | {child}'s plan and emergency medication travel in the vehicle within reach of the educator, not in the boot and not in the sun. If a seizure happens in the vehicle, stop in a safe place, follow the plan and never leave the children alone. | Educator | Moderate |
| 20 | Playgroups, excursions and visits to other services | All educators and adults must be made aware of {child}'s condition. Show where the plan and the emergency medication are, and what a seizure looks like and what to do. | Educator | High |
| 21 | Child having a seizure | Stay calm and note the time it starts. Stay with {child}. Protect them from injury: move hazards away and put something soft under the head. Do not hold them down and do not put anything in the mouth. Loosen tight clothing. When the movements stop, or as soon as it is safe, turn {child} onto their side. Give the emergency medication only as written in the plan, by a trained educator. Keep the other children away and calm. Call 000 if the seizure lasts more than 5 minutes (or the time in the plan), if seizures come one after another, if {child} is injured or has trouble breathing or does not wake up, or if it happens in water. Then call the parents. | Educator | Critical |
| 22 | Seizure in or near water | Take {child} out of the water as soon as it is safe, call 000 even if the seizure stopped, and check breathing. Start CPR if {child} is unresponsive and not breathing normally. | Educator | Critical |
| 23 | After a seizure | Stay with {child} until fully awake, keep them on their side if they are drowsy, watch their breathing, and let them rest. Write down the start and end time, what it looked like and what was done. Complete the Incident, Injury, Trauma and Illness record and notify the parents and {service}. {service} reports a serious incident to the regulatory authority when it is required. {child} goes back to play only when the plan says so. | Educator | Moderate |
| 24 | The other children | After a seizure, explain in simple words what happened and that {child} is well, and reassure any child who was frightened. | Educator | Low |
| 25 | Communication with the family | The parents tell the educator in writing on arrival of any seizure or missed medication in the past 48 hours, and the cause if known. Every conversation about the condition goes through Chat or is written as a note in the History of this plan. | Educator / Parent | Moderate |

## General · 16 filas · 13 líneas de comunicación
**Para qué sirve** (lo ve quien elige la plantilla): Any other medical condition (eczema, heart condition, cystic fibrosis…).

**Communication plan**: las 12 líneas de arriba con "medical management plan", más:

| Who | Will |
|---|---|
| Educator | Will tell you the same day about any symptom, emergency or use of medication for {child}'s condition. |

**Risk minimisation plan**

| # | Risk | Strategy | Who |
|---|---|---|---|
| 1 | General | This plan, with its communication plan and risk minimisation plan, is completed in consultation with the parents and signed by the parents, the educator and the coordinator. Link to the medical conditions policy. | Service | Moderate |
| 2 | Medical management plan | A current medical management plan completed and signed by the child's doctor is in this plan before care starts. It is displayed in the service where educators can see it at once and is not locked away. The parents give an updated plan every year, whenever it changes, or before it expires. | Educator / Parent | High |
| 3 | Identified triggers and signs | Ensure that all required documentation is completed before care starts. The known triggers, the early signs of a problem and what each one needs are written in this plan, and every educator who looks after {child} knows them. | Educator | High |
| 4 | Medication and equipment | Medication and any equipment {child} needs are provided by the parents, labelled with {child}'s name and in date. They are kept where educators can reach them at once and out of the reach of children. A written note close to the medical management plan says where they are. The expiry dates are checked every month. | Educator / Parent | High |
| 5 | Authorisation to give medication (Regulations 92 to 94) | Medication is only given with the written authorisation of the parents and recorded in a Medication form. In an anaphylaxis or asthma emergency it can be given without authorisation (Regulation 94): the parents and the service are told as soon as possible. | Educator | Moderate |
| 6 | New professionals in contact with {child} | Ensure any relief educator, assistant, volunteer or any other professional who is in contact with {child} reads the medical condition plan, is shown where the plan, the medication and the equipment are, and signs an acknowledgment document. | Educator | High |
| 7 | The medication date is due | Check the medication quarterly. | Educator / Parent | Moderate |
| 8 | Medical condition changed and {service} has no information for managing it | Check with the family if the situation changes and update all the documentation. Review this plan every 12 months, after any emergency or incident, and whenever the doctor changes the plan or the medication. | Service | High |
| 9 | Changes in the service | Before a new child starts, a new activity, product or food is used, or the routine changes, check it against this plan and talk to the family when it can affect {child}. | Educator | Moderate |
| 10 | Training | The educator holds current approved first aid, anaphylaxis management and emergency asthma management training (Regulation 136(3)), and any training the doctor or the plan asks for this condition. | Educator | High |
| 11 | Going on outings: medication unavailable | Always have {child}'s medical action plan, the medication, any equipment and a charged phone with me when leaving the house, and check them before leaving. | Educator | High |
| 12 | Playgroups, excursions and visits to other services | All educators and adults must be made aware of {child}'s medical condition to avoid raising any triggers. Indicate where the medical plan plan and medication are. | Educator | Moderate |
| 13 | Activities and routine | Check the daily routine, the activities and the rest and meal times against the plan, and adapt them when they can trigger a problem for {child}. Talk to the parents about any activity you are unsure about. | Educator | Moderate |
| 14 | Emergency: signs of a serious problem | Follow {child}'s medical action plan. If the plan is not clear or {child} does not improve, phone an ambulance (000), then phone the parents and {service}. Start first aid, including CPR if {child} is unresponsive and not breathing normally. | Educator | Critical |
| 15 | After an emergency | Complete the Incident, Injury, Trauma and Illness record as soon as practicable and notify the parents and {service}. {service} reports a serious incident to the regulatory authority when it is required. The plan is reviewed with the parents before {child} returns, and the medication that was used is replaced. | Service | Moderate |
| 16 | Communication with the family | The parents tell the educator in writing on arrival of any symptoms that needed medication in the past 48 hours and the cause, if known. Every conversation about the condition goes through Chat or is written as a note in the History of this plan. | Educator / Parent | Moderate |

