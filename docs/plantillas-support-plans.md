# Plantillas de Support Plans (borrador de contenido)

**Estado: Opción** (propuesta de Claude como experta en support plans, 16/12/2026). Es una **base para personalizar** por servicio y por niño; Irene dijo el 16/12/2026 que no tiene que revisarla por ahora. Texto visible de la app en inglés; este documento, en español. Es el contenido que irá en las plantillas del modelo marco + plantillas de `base-individual-support.md`. Mismo formato que `plantillas-medical-conditions.md`.

## Cómo está hecho
- **Tres plantillas de tipo "Support need"**: ADHD (19 filas), Autism (17) y Additional needs (17), más el **Support Plan Communication** (una por servicio, el marco dice cuál usa).
- Las filas de `riskcare` (19/17/17, 22/11/2026) **no están en ningún fichero** (salieron de un SQL pegado en el chat), así que son un texto nuevo, no una copia. Hay que revisarlas.
- Cada fila es **Risk / Strategy / Who**. El **nivel** va vacío: depende del niño y se pone en el plan con la matriz ACECQA (como en Medical Conditions).
- **Who**: Educator, Parent, Service o "Educator / Parent". Se puede cambiar en el plan.
- `{child}` y `{service}` se sustituyen al crear el plan.
- Nada clínico ni diagnóstico: las plantillas hablan de lo que hace el servicio. Lo que digan el pediatra, el psicólogo o el terapeuta del niño manda y va en el plan. Los medicamentos van en un Medication form (Care > Medication), no aquí.
- Revisión pedagógica pendiente: Irene o una educadora con experiencia en inclusión, antes de publicar.
- Referencias: Education and Care Services National Regulations (reglas 155, 156 y 168) y National Quality Standard (QA1 y QA6).

## Nivel de riesgo (22/12/2026)
Irene, 22/12/2026: todas las filas de todas las plantillas salen ya con nivel (**Decidido**); después se puede cambiar. Los valores son **Opción** de Claude como experto en seguridad, con la misma escala que Medical Conditions: Low (minor, unlikely), Moderate (moderate, possible), High (major, unlikely), Critical (major, likely).

## Support Plan Communication · 9 líneas
Las mismas 9 líneas van copiadas dentro de cada plantilla (decidido por Irene el 16/12/2026: el communication plan está en cada plantilla); cada servicio las cambia en la plantilla que use.

| Who | Will |
|---|---|
| Educator | Will read {child}'s quick guide before each shift and use the same words and tools every day. |
| Educator | Will tell the parents at pick-up how the day went, starting with what went well. |
| Educator | Will tell the parents the same day about any incident or any new difficult situation. |
| Supervisor | Will make sure every relief educator, assistant, volunteer or student reads {child}'s plan before working with {child}. |
| Supervisor | Will review {child}'s plan with the educator at least once a year, and whenever something changes. |
| Supervisor | Will update the plan after each new report from a professional, with the parents' written consent to share it. |
| Parents | Will tell the educator about changes at home, in sleep, in food or in medication as soon as possible. |
| Parents | Will give the service each new report or advice from a professional who supports {child}. |
| Parents | Will tell the educator which words and tools work at home so the service can use them too. |

## ADHD · 19 filas
**Para qué sirve** (lo ve quien elige la plantilla): Attention, impulsivity and high activity.

| Risk | Strategy | Who | Level |
|---|---|---|---|
| {child} runs off during outings or transitions | Hold hands at the gate and in car parks. Give {child} a job during transitions. Count the children at every transition. | Educator | Critical |
| {child} leaves the yard or the service | Gates closed and checked each time. {child} is never left alone near a gate. {child} stays in the line of sight of an educator. | Educator | High |
| {child} hurts self or others when frustrated | Notice the early signs. Offer a movement break or the calm space before it builds up. Step in early and stay calm. | Educator | High |
| Impulsive use of equipment (climbing, throwing, water) | Short rules shown with pictures. Stay close to high-risk equipment and activities. | Educator | High |
| {child} cannot sit through group times | Keep group times short. Seat {child} near an educator. Offer a fidget tool, or let {child} stand at the back. | Educator | Low |
| {child} finds it hard to wait for a turn | Use a visual timer and "first, then". Give {child} a job while waiting. | Educator | Low |
| Stopping an activity {child} likes | Warn 5 minutes and 2 minutes before. Use a countdown. Say what comes next. | Educator | Moderate |
| Instructions are missed when there are many at once | Say {child}'s name first. Give one instruction at a time. Check {child} has understood. | Educator | Moderate |
| {child} is tired and over-active at the end of the day | Plan active play before quiet times. Offer a quiet choice. Tell the parents how the day went. | Educator | Moderate |
| {child} finds quiet rest difficult | Offer a quiet rest option. Do not force {child} to sleep. Tell the parents what happened. | Educator / Parent | Low |
| Busy or noisy times overwhelm {child} | Offer a quiet corner. Lower the noise where possible. Offer headphones if {child} uses them. | Educator | Moderate |
| Conflicts with other children | Stay close. Give {child} the words to use. Praise good play at once. Tell the parents about incidents the same day. | Educator | Moderate |
| Constant corrections lower {child}'s confidence | Praise the specific thing {child} did well. Give reminders in private. Build on {child}'s strengths and interests. | Educator | Low |
| Medication given at the service is not as prescribed | Give medication only as written in the signed Medication form (Care > Medication). Record every dose. | Educator | High |
| A change in medication is not shared | The parents tell the educator the same day and update the Medication form. The coordinator updates the plan. | Parent | High |
| What works at home and at the service is different | A short chat at pick-up. Use the same words and tools at home and at the service. | Educator / Parent | Low |
| A relief educator or assistant does not know what helps | Read this plan with every relief educator, assistant, volunteer or student before they work with {child}. | Service | High |
| Advice from a professional is not in the plan | The parents give each new report. The coordinator updates the plan and files the report with the parents' consent. | Parent | Moderate |
| The plan is out of date as {child} grows | Review the plan every 12 months and whenever something changes. | Service | Moderate |

## Autism · 17 filas
**Para qué sirve**: Communication, sensory needs and routines.

| Risk | Strategy | Who | Level |
|---|---|---|---|
| {child} leaves the group or the service when overwhelmed | Keep gates closed and checked. Show the calm space early. An educator keeps {child} in sight. | Educator | Critical |
| Loud or sudden noises distress {child} | Warn {child} before a loud noise. Offer ear defenders. Plan noisy activities away from {child}. | Educator | Moderate |
| Changes to the routine without warning | Use a picture timetable every morning. Tell {child} before each change and show what comes next. | Educator | Moderate |
| Moving from one activity to another is hard | Use a countdown and a transition object. Give {child} a job to do while moving. | Educator | Moderate |
| {child} cannot make needs understood and gets frustrated | Use pictures, signs or {child}'s communication device. Give {child} time to answer. Never take the device away. | Educator | Moderate |
| Sensory sensitivity (textures, food, clothes, light, smells) | Offer other choices without pressure. Let {child} watch first. Tell the parents what upset {child}. | Educator | Moderate |
| A meltdown or shutdown | Stay calm and use few words. Reduce noise and demands. Keep {child} and others safe. Do not restrain. Give time to recover before talking about it. | Educator | High |
| {child} eats only a few foods | Offer the foods the parents list as safe, with new foods beside them and no pressure. Check allergies first. | Educator / Parent | Moderate |
| {child} needs help with toileting or personal care | Follow the routine the parents describe. Use pictures. Keep it private and calm. | Educator | Low |
| Social play with other children is hard | Join in small steps. Use {child}'s interests to connect. Help the other children understand. | Educator | Low |
| Unfamiliar adults or places | Visit first when possible. Show photos of new people and places. Let {child} watch before joining. | Educator | Moderate |
| Repetitive movements or special interests | Allow them when safe. Use the interest as a bridge to other play. | Educator | Low |
| {child} does not notice danger (roads, water, strangers) | Stay within arm's reach near danger. Teach one simple rule at a time with pictures. | Educator | Critical |
| Outings and excursions | Prepare {child} with a story or photos beforehand. Add an educator for the outing. Plan a calm space. | Educator | High |
| Therapy advice (speech, OT, other) is not shared | The parents share the therapist's strategies. The coordinator updates the plan. | Parent | Moderate |
| A relief educator or assistant does not know what helps | Read this plan with every relief educator, assistant, volunteer or student before they work with {child}. | Service | High |
| The plan is out of date as {child} grows | Review the plan every 12 months and whenever something changes. | Service | Moderate |

## Additional needs · 17 filas
**Para qué sirve**: Any other support need: speech, sensory, physical, developmental.

| Risk | Strategy | Who | Level |
|---|---|---|---|
| {child} is not understood and gets frustrated | Use picture cards. Give {child} time to answer. Give one instruction at a time. | Educator | Moderate |
| Instructions are not followed at the same pace as the group | Show what to do. Break each task into small steps. Praise each step. | Educator | Low |
| Spaces or equipment are hard to use (mobility, access) | Check the spaces before each activity. Adapt the equipment. Keep paths clear. | Educator | Moderate |
| Fine or gross motor activities are hard | Offer adapted tools and other ways to take part. Never single {child} out. | Educator | Low |
| Sensory discomfort (labels, noise, messy play) | Offer gloves or another choice. Let {child} watch first. | Educator | Low |
| Hearing or vision aids are not at hand | Check at arrival that the aids are on and working. Keep spares and batteries in the bag. | Educator / Parent | High |
| Other equipment (splints, communication device) is not at hand | The parents send it each day. The educator checks it at arrival and keeps it charged. | Educator / Parent | High |
| {child} needs help with eating, drinking or personal care | Follow the routine the parents describe. Keep it private and respectful. | Educator | Moderate |
| {child} is tired or in pain | Offer a rest. Watch for signs. Tell the parents the same day. | Educator | Moderate |
| {child} reacts strongly because of the need | Stay calm. Look for the reason. Offer a calm space. Never punish. | Educator | Moderate |
| {child} is left out of play | Adapt the game so {child} can join. Help the other children understand. | Educator | Low |
| Outings and excursions | Check access and toilets beforehand. Add an educator if needed. Take the equipment {child} uses. | Educator | High |
| A change in therapy or professionals is not shared | The parents tell the educator. The coordinator updates the plan. | Parent | Moderate |
| The parents' worries are not heard | A short chat at pick-up. A longer meeting when needed, with the coordinator. | Service | Low |
| The move to school is near | Start preparing the year before with the parents and the school. Share the plan with the school only with the parents' written consent. | Service | Low |
| A relief educator or assistant does not know what helps | Read this plan with every relief educator, assistant, volunteer or student before they work with {child}. | Service | High |
| The plan is out of date as {child} grows | Review the plan every 12 months and whenever something changes. | Service | Moderate |

---

# Ampliación (16/12/2026): biblioteca base de tipos de apoyo
Irene (16/12/2026): "no tengo que revisarlo por ahora; crea una base de lo que se puede usar, luego habrá que personalizarlo según el caso". Por eso se añaden más tipos. Cada servicio publica solo los que usa y los cambia; el plan se adapta a cada niño. Todas siguen el mismo formato y las mismas reglas de arriba (nivel vacío, sin diagnóstico ni medicación, `{child}`).

## Speech and language · 14 filas
**Para qué sirve**: Delay or difficulty with speech, language or communication.

| Risk | Strategy | Who | Level |
|---|---|---|---|
| {child} is not understood and gets frustrated | Repeat back what you understood. Offer two choices. Use pictures or signs. Never pretend to understand. | Educator | Moderate |
| {child} misses or misunderstands instructions | Say {child}'s name first. Use short sentences with a gesture or a picture. Check {child} has understood. | Educator | Moderate |
| {child} finds group times and conversations hard to join | Keep groups small. Give {child} time to answer. Use pictures or props. | Educator | Low |
| {child}'s needs are met without {child} having to ask | Wait and give {child} a chance to ask first. Model the word, then give the item. | Educator | Low |
| The communication tool (pictures, signs, device) is not at hand | Keep it within {child}'s reach all day. The parents send it charged. Never take it away as a consequence. | Educator / Parent | Moderate |
| {child} gets frustrated and hits or throws | Name the feeling and give {child} the words or the picture. Offer a calm space. | Educator | High |
| Other children tease or copy {child}'s speech | Model kind talk. Teach the children to wait and to ask "do you want…?". Step in at once. | Educator | Low |
| {child} cannot say when hurt, unwell or scared | Check in often. Watch for signs. Give {child} a picture or sign to say "hurt". Tell the parents the same day. | Educator | High |
| {child} feels pressure to speak fluently | Do not finish {child}'s sentences. Speak slowly. Show you are not in a hurry. | Educator | Low |
| Hearing has not been checked | The parents share the latest hearing results with the service. Seat {child} near the educator, away from noise. | Parent | Moderate |
| Noisy rooms make talking harder | Have a quiet corner for talking and reading. Reduce background noise at group times. | Educator | Low |
| Speech therapy advice is not used at the service | The parents share the therapist's strategies. Use them in play. The coordinator updates the plan. | Service | Low |
| A relief educator or assistant does not know what helps | Read this plan with every relief educator, assistant, volunteer or student before they work with {child}. | Service | High |
| The plan is out of date as {child} grows | Review the plan every 12 months and whenever something changes. | Service | Moderate |

## Sensory processing · 14 filas
**Para qué sirve**: Strong reactions to noise, touch, food, light or movement.

| Risk | Strategy | Who | Level |
|---|---|---|---|
| Loud or sudden noises distress {child} | Warn {child} before a loud noise. Offer ear defenders. Move noisy activities away. | Educator | Moderate |
| Touch, textures or messy play upset {child} | Offer gloves, tools or another choice. Let {child} watch first. Never force {child} to touch. | Educator | Low |
| Food textures, smells or tastes | Offer the foods the parents list as safe, with no pressure. Keep strong smells away from the table. | Educator / Parent | Low |
| Bright lights or busy rooms overwhelm {child} | Lower the lights where possible. Keep walls and tables calm. Offer a quiet corner. | Educator | Moderate |
| {child} seeks movement, pressure or crashing | Offer safe ways: pushing, carrying, climbing, a squeeze or a blanket. Keep clear space around {child}. | Educator | High |
| {child} avoids movement, heights or feet off the ground | Let {child} choose. Offer lower equipment. Stay close. Praise each try. | Educator | Low |
| {child} reaches overload | Take {child} to the calm space early. Use few words. Reduce demands. Do not restrain. | Educator | High |
| Hat, sunscreen, shoes or clothes are hard to accept | Offer a choice of hat and sunscreen. Try other textures. Keep sun safety: shade and a hat for outdoor play. | Educator / Parent | Moderate |
| Crowds, queues and transitions | Go first or last. Give a warning and a job. Offer headphones if {child} uses them. | Educator | Moderate |
| Toilets and hand dryers (noise, echo) | Offer a towel instead of the dryer. Let {child} use the toilet when it is quiet. | Educator | Low |
| Outings and excursions | Prepare {child} with photos beforehand. Take the sensory tools. Plan a quiet place. | Educator | High |
| The occupational therapist's advice is not used | The parents share the sensory plan. Use it in the daily routine. The coordinator updates the plan. | Service | Low |
| A relief educator or assistant does not know what helps | Read this plan with every relief educator, assistant, volunteer or student before they work with {child}. | Service | High |
| The plan is out of date as {child} grows | Review the plan every 12 months and whenever something changes. | Service | Moderate |

## Emotional wellbeing and behaviour · 15 filas
**Para qué sirve**: Anxiety, separation, strong emotions, or behaviour that needs support. Trauma-informed.

| Risk | Strategy | Who | Level |
|---|---|---|---|
| {child} is very upset at drop-off | Use the same goodbye every day. Keep it short and warm. Send a message to the parents when {child} has settled. | Educator / Parent | Moderate |
| {child} has strong anxiety or panic | Stay close and calm. Name the feeling. Use breathing, a comfort object or the calm space. | Educator | High |
| {child} has outbursts or hurts others | Keep everyone safe. Stay calm and use few words. Do not punish. Talk about it later, when {child} is calm. | Educator | High |
| {child} withdraws or goes quiet | Stay near without pressure. Offer a quiet activity. Tell the parents if it lasts. | Educator | Moderate |
| Something reminds {child} of a past event | Learn the triggers from the parents. Avoid them where possible. Respond with calm and safety, not demands. | Educator / Parent | High |
| Change of educator or a relief educator | Prepare {child} with a photo and a name. The usual educator introduces the new one. | Service | Moderate |
| Conflicts with other children | Stay close. Give {child} the words. Praise good play. Tell the parents about incidents the same day. | Educator | Moderate |
| {child} cannot name feelings | Use feelings pictures and stories. Name feelings during play. | Educator | Low |
| {child} hurts self | Stay with {child}. Keep {child} safe. Tell the parents and the coordinator the same day. | Educator | Critical |
| {child} has poor sleep or is tired | The parents tell the educator about sleep. Offer a rest. Lower demands on tired days. | Educator / Parent | Low |
| Educators respond in different ways | Everyone uses the same words and steps from this plan. Share what works at team meetings. | Service | Moderate |
| Advice from a psychologist or counsellor is not in the plan | The parents give each new report or advice. The coordinator updates the plan with their consent. | Service | Moderate |
| A child protection concern | Follow the service's child protection policy and reporting obligations at once. Do not wait for the plan. | Service | Critical |
| A relief educator or assistant does not know what helps | Read this plan with every relief educator, assistant, volunteer or student before they work with {child}. | Service | High |
| The plan is out of date as {child} grows | Review the plan every 12 months and whenever something changes. | Service | Moderate |

## Physical disability or mobility · 15 filas
**Para qué sirve**: Difficulty moving, using the body or getting around; use of equipment.

| Risk | Strategy | Who | Level |
|---|---|---|---|
| Spaces, paths or play areas are hard to use | Check access before each activity. Keep paths clear. Adapt the equipment or the activity. | Educator | Moderate |
| Lifting, transfers or positioning | Use the method the parents or the therapist show, and the equipment. Never lift alone if the plan says two. Two trained educators when required. | Educator | High |
| Wheelchair, walker, orthotics or splints are not at hand or not working | The parents send what {child} uses. Check it at arrival and keep it within reach. | Educator / Parent | High |
| {child} falls | Clear space. Soft surfaces where possible. Stay close during active play. Write down every fall and tell the parents. | Educator | High |
| {child} is tired or in pain | Offer rests. Watch for signs. Tell the parents the same day. | Educator | Moderate |
| Toileting and personal care | Follow the routine the parents describe. Keep it private and respectful. Follow the service's policy on who helps. | Educator | Moderate |
| Emergency evacuation | Write {child}'s evacuation plan: who helps, which route, which equipment. Practise it with every drill. | Service | Critical |
| Outdoor surfaces (sand, grass, slopes) | Offer a firm path. Check the surface before play. Stay close on slopes and steps. | Educator | Moderate |
| Fine motor tasks are hard | Offer adapted tools. Give more time. Never do it for {child} without asking. | Educator | Low |
| {child} cannot join the play | Adapt the game. Place the activity at {child}'s level. Help the other children include {child}. | Educator | Low |
| Outings, transport and excursions | Check access, toilets and transport beforehand. Add an educator if needed. Take the equipment. | Educator | High |
| The physiotherapist's or therapist's program is not followed | The parents share the exercises. Use them in play when it is safe. The coordinator updates the plan. | Service | Moderate |
| Relief educators do not know the equipment or the transfers | Show every relief educator and assistant how to use the equipment before they work with {child}. | Service | High |
| The move to school is near | Start preparing the year before with the parents and the school. Share the plan only with the parents' written consent. | Service | Low |
| The plan is out of date as {child} grows | Review the plan every 12 months and whenever something changes. Equipment often changes as {child} grows. | Service | Moderate |

## Hearing or vision · 13 filas
**Para qué sirve**: Hearing loss, vision loss or use of hearing aids or glasses.

| Risk | Strategy | Who | Level |
|---|---|---|---|
| Hearing aids, implants or glasses are not on or not working | Check at arrival. Keep spare batteries and a case in the bag. Tell the parents if anything is lost or broken. | Educator / Parent | High |
| {child} cannot hear or see the educator | Sit {child} close, with light on your face. Say {child}'s name first. Face {child} and speak clearly. | Educator | Moderate |
| Background noise makes hearing hard | Reduce noise. Use a quiet corner for talking and stories. | Educator | Low |
| Visual or hearing alerts are missed | Use gestures, light signals or a touch on the shoulder. Check {child} has seen or heard the signal. | Educator | High |
| Obstacles in the yard or rooms | Keep furniture and equipment in the same place. Tell {child} before anything is moved. | Educator | High |
| {child} is startled by touch | Say {child}'s name and say what you are about to do before you touch. | Educator | Low |
| Other children do not know how to help | Teach the children simple ways to include {child}: say the name first, face {child}, share the toys. | Educator | Low |
| Stories and activities are hard to follow | Use big pictures, touch objects and clear words. Describe what is happening. | Educator | Low |
| Outings and excursions | Visit first when possible. Describe the place. Stay close in crowds. | Educator | High |
| Safety in an emergency | Agree with the parents how {child} will know about an alarm and how an educator will bring {child} out. Practise it. | Service | Critical |
| Advice from a specialist is not in the plan | The parents share the specialist's advice. The coordinator updates the plan. | Service | Moderate |
| A relief educator or assistant does not know what helps | Read this plan with every relief educator, assistant, volunteer or student before they work with {child}. | Service | High |
| The plan is out of date as {child} grows | Review the plan every 12 months and whenever something changes. | Service | Moderate |

## Developmental delay · 14 filas
**Para qué sirve**: Global developmental delay, Down syndrome, or learning at a slower pace.

| Risk | Strategy | Who | Level |
|---|---|---|---|
| Activities are too hard or too fast | Break each activity into small steps. Show, then help, then let {child} try. Praise each step. | Educator | Low |
| {child} does not understand routines | Use the same routine and the same words every day. Use a picture timetable. | Educator | Moderate |
| {child} does not notice danger | Stay within arm's reach near water, roads and heights. Teach one simple rule at a time. | Educator | Critical |
| {child} has trouble communicating | Use pictures, signs and simple words. Give {child} time to answer. | Educator | Moderate |
| Eating and swallowing difficulty | Follow the advice of the speech pathologist or dietitian. Seat {child} upright. Supervise every meal. | Educator | Critical |
| Toilet learning and personal care | Follow the routine the parents describe. Give time. Never show frustration. | Educator / Parent | Low |
| {child} is tired easily | Offer rests. Mix active and quiet times. Tell the parents about unusually tired days. | Educator | Low |
| {child} plays alone or is left out | Join in small steps. Pair {child} with a kind child. Adapt the game. | Educator | Low |
| {child} wants independence | Let {child} try first. Offer help in small steps. Praise the effort. | Educator | Low |
| Outings and excursions | Prepare {child} with photos. Add an educator. Stay close. | Educator | High |
| Therapy advice (speech, occupational, physiotherapy) is not used | The parents share it. Use the strategies in play. The coordinator updates the plan. | Service | Low |
| The move to school is near | Start preparing the year before with the parents and the school. Share the plan only with the parents' written consent. | Service | Low |
| A relief educator or assistant does not know what helps | Read this plan with every relief educator, assistant, volunteer or student before they work with {child}. | Service | High |
| The plan is out of date as {child} grows | Review the plan every 12 months and whenever something changes. | Service | Moderate |

## General (any other support need) · 12 filas
**Para qué sirve**: Anything that does not fit the others. The coordinator adds the child's own rows.

| Risk | Strategy | Who | Level |
|---|---|---|---|
| A situation that is hard for {child} and what {child} does | Write it here with the parents. Note what you see, not what you think. | Educator / Parent | Moderate |
| {child} is not understood | Use pictures, signs or simple words. Give {child} time to answer. | Educator | Moderate |
| Safety (yard, water, roads, outings) | Say where {child} needs an adult close and when. | Educator | High |
| Routine and changes | Use a picture timetable. Warn {child} before a change. | Educator | Moderate |
| Noise, touch or crowds upset {child} | Offer a quiet corner and a choice. Let {child} watch first. | Educator | Moderate |
| Play with other children | Join in small steps. Adapt the game. Help the other children understand. | Educator | Low |
| Eating, toileting or personal care | Follow the routine the parents describe. Keep it private and respectful. | Educator | Low |
| {child} reaches overload | Go to the calm space. Use few words. Reduce demands. Do not restrain. | Educator | High |
| Advice from a professional is not in the plan | The parents give each new report. The coordinator updates the plan with their consent. | Service | Moderate |
| What works at home and at the service is different | A short chat at pick-up. Use the same words and tools. | Educator / Parent | Low |
| A relief educator or assistant does not know what helps | Read this plan with every relief educator, assistant, volunteer or student before they work with {child}. | Service | High |
| The plan is out of date as {child} grows | Review the plan every 12 months and whenever something changes. | Service | Moderate |

---

# Marco: preguntas de partida (Opción, 16/12/2026)
Las preguntas del marco "Support Plan" que entran de serie. Cada servicio las cambia en Master Data > Forms. Marca ★ = va en la Quick guide.

**1. General information** (la coordinadora)
- Parents and guardians (tabla; empieza con los de la ficha del niño).
- Professionals who support the child (tabla: nombre, rol, teléfono).

**2. About the support need** (el padre, luego la coordinadora revisa)
- Name of the support need (obligatoria; sale en la lista).
- ★ What support does {child} need? (obligatoria; la primera: dice claramente qué apoyo hace falta. Irene, 22/12/2026).
- Strengths and interests.
- ★ Hard situations and how {child} reacts (tabla: Situation, How {child} reacts).
- ★ How do you know {child} needs support? (señales).
- ★ What helps.
- ★ Calming and support tools.
- Sensory profile.
- Does {child} take medication for this? (Yes / No) → "Which medication, and when?" solo si Yes (el detalle va en un Medication form).
- Report from a professional (fichero, o "We do not have one" con motivo).
- New report due on (fecha; caduca).

**3. Communication plan** (la coordinadora): tabla Who / Will; empieza con la plantilla Support Plan Communication del servicio.

**4. Strategies** (coordinadora o educadora): tabla Risk / Strategy / Who / Level; empieza con la plantilla elegida o vacía.

Al final de la parte 4: **Renew this plan on** (fecha; Calendar y To do). Ya no está en General information (22/12/2026).

**5. Signatures**: lo que acepta el padre (cuatro frases: el plan y sus acuerdos; que el personal de relevo, los asistentes y los voluntarios lean la guía; compartir información con otros profesionales solo con su consentimiento por escrito; avisar de cambios y revisar el plan cada 12 meses) y "I have read the whole plan above and I agree to it". Firman el padre que recibe el plan, su educadora y una coordinadora (Approvals).

## Opcionales que un servicio puede añadir sin programar
Goals (objetivos con fecha y quién ayuda), Meetings with professionals (fecha, con quién, qué se acordó), Consent to share information (a quién), Transition to school (fecha, escuela, qué se comparte).
