// GENERATED from docs/plantillas-support-plans.md (16/12/2026; Opción de Claude, a base to adapt: Irene, 16/12/2026,
// "crea una base de lo que se puede usar, luego habrá que personalizarlo"). The templates of Support Plans: each with its
// communication plan (the same Support Plan Communication lines in all) and its strategies. {child} and {service} are
// replaced when a plan is created. The level of each strategy is empty: it depends on the child.
// Do not edit by hand: the doc is the source; this is its data.

import type { SeedTemplate } from "@/lib/care-plans/template-seed";

export const SUPPORT_SEEDS: SeedTemplate[] = [
  {
    "key": "adhd",
    "name": "ADHD",
    "description": "Attention, impulsivity and high activity.",
    "comm": [
      {
        "who": "Educator",
        "will": "Will read {child}'s quick guide before each shift and use the same words and tools every day."
      },
      {
        "who": "Educator",
        "will": "Will tell the parents at pick-up how the day went, starting with what went well."
      },
      {
        "who": "Educator",
        "will": "Will tell the parents the same day about any incident or any new difficult situation."
      },
      {
        "who": "Supervisor",
        "will": "Will make sure every relief educator, assistant, volunteer or student reads {child}'s plan before working with {child}."
      },
      {
        "who": "Supervisor",
        "will": "Will review {child}'s plan with the educator at least once a year, and whenever something changes."
      },
      {
        "who": "Supervisor",
        "will": "Will update the plan after each new report from a professional, with the parents' written consent to share it."
      },
      {
        "who": "Parents",
        "will": "Will tell the educator about changes at home, in sleep, in food or in medication as soon as possible."
      },
      {
        "who": "Parents",
        "will": "Will give the service each new report or advice from a professional who supports {child}."
      },
      {
        "who": "Parents",
        "will": "Will tell the educator which words and tools work at home so the service can use them too."
      }
    ],
    "risks": [
      {
        "risk": "{child} runs off during outings or transitions",
        "strategy": "Hold hands at the gate and in car parks. Give {child} a job during transitions. Count the children at every transition.",
        "who": "educator"
      },
      {
        "risk": "{child} leaves the yard or the service",
        "strategy": "Gates closed and checked each time. {child} is never left alone near a gate. {child} stays in the line of sight of an educator.",
        "who": "educator"
      },
      {
        "risk": "{child} hurts self or others when frustrated",
        "strategy": "Notice the early signs. Offer a movement break or the calm space before it builds up. Step in early and stay calm.",
        "who": "educator"
      },
      {
        "risk": "Impulsive use of equipment (climbing, throwing, water)",
        "strategy": "Short rules shown with pictures. Stay close to high-risk equipment and activities.",
        "who": "educator"
      },
      {
        "risk": "{child} cannot sit through group times",
        "strategy": "Keep group times short. Seat {child} near an educator. Offer a fidget tool, or let {child} stand at the back.",
        "who": "educator"
      },
      {
        "risk": "{child} finds it hard to wait for a turn",
        "strategy": "Use a visual timer and \"first, then\". Give {child} a job while waiting.",
        "who": "educator"
      },
      {
        "risk": "Stopping an activity {child} likes",
        "strategy": "Warn 5 minutes and 2 minutes before. Use a countdown. Say what comes next.",
        "who": "educator"
      },
      {
        "risk": "Instructions are missed when there are many at once",
        "strategy": "Say {child}'s name first. Give one instruction at a time. Check {child} has understood.",
        "who": "educator"
      },
      {
        "risk": "{child} is tired and over-active at the end of the day",
        "strategy": "Plan active play before quiet times. Offer a quiet choice. Tell the parents how the day went.",
        "who": "educator"
      },
      {
        "risk": "{child} finds quiet rest difficult",
        "strategy": "Offer a quiet rest option. Do not force {child} to sleep. Tell the parents what happened.",
        "who": "educator_parent"
      },
      {
        "risk": "Busy or noisy times overwhelm {child}",
        "strategy": "Offer a quiet corner. Lower the noise where possible. Offer headphones if {child} uses them.",
        "who": "educator"
      },
      {
        "risk": "Conflicts with other children",
        "strategy": "Stay close. Give {child} the words to use. Praise good play at once. Tell the parents about incidents the same day.",
        "who": "educator"
      },
      {
        "risk": "Constant corrections lower {child}'s confidence",
        "strategy": "Praise the specific thing {child} did well. Give reminders in private. Build on {child}'s strengths and interests.",
        "who": "educator"
      },
      {
        "risk": "Medication given at the service is not as prescribed",
        "strategy": "Give medication only as written in the signed Medication form (Care > Medication). Record every dose.",
        "who": "educator"
      },
      {
        "risk": "A change in medication is not shared",
        "strategy": "The parents tell the educator the same day and update the Medication form. The coordinator updates the plan.",
        "who": "parent"
      },
      {
        "risk": "What works at home and at the service is different",
        "strategy": "A short chat at pick-up. Use the same words and tools at home and at the service.",
        "who": "educator_parent"
      },
      {
        "risk": "A relief educator or assistant does not know what helps",
        "strategy": "Read this plan with every relief educator, assistant, volunteer or student before they work with {child}.",
        "who": "service"
      },
      {
        "risk": "Advice from a professional is not in the plan",
        "strategy": "The parents give each new report. The coordinator updates the plan and files the report with the parents' consent.",
        "who": "parent"
      },
      {
        "risk": "The plan is out of date as {child} grows",
        "strategy": "Review the plan every 12 months and whenever something changes.",
        "who": "service"
      }
    ]
  },
  {
    "key": "autism",
    "name": "Autism",
    "description": "Communication, sensory needs and routines.",
    "comm": [
      {
        "who": "Educator",
        "will": "Will read {child}'s quick guide before each shift and use the same words and tools every day."
      },
      {
        "who": "Educator",
        "will": "Will tell the parents at pick-up how the day went, starting with what went well."
      },
      {
        "who": "Educator",
        "will": "Will tell the parents the same day about any incident or any new difficult situation."
      },
      {
        "who": "Supervisor",
        "will": "Will make sure every relief educator, assistant, volunteer or student reads {child}'s plan before working with {child}."
      },
      {
        "who": "Supervisor",
        "will": "Will review {child}'s plan with the educator at least once a year, and whenever something changes."
      },
      {
        "who": "Supervisor",
        "will": "Will update the plan after each new report from a professional, with the parents' written consent to share it."
      },
      {
        "who": "Parents",
        "will": "Will tell the educator about changes at home, in sleep, in food or in medication as soon as possible."
      },
      {
        "who": "Parents",
        "will": "Will give the service each new report or advice from a professional who supports {child}."
      },
      {
        "who": "Parents",
        "will": "Will tell the educator which words and tools work at home so the service can use them too."
      }
    ],
    "risks": [
      {
        "risk": "{child} leaves the group or the service when overwhelmed",
        "strategy": "Keep gates closed and checked. Show the calm space early. An educator keeps {child} in sight.",
        "who": "educator"
      },
      {
        "risk": "Loud or sudden noises distress {child}",
        "strategy": "Warn {child} before a loud noise. Offer ear defenders. Plan noisy activities away from {child}.",
        "who": "educator"
      },
      {
        "risk": "Changes to the routine without warning",
        "strategy": "Use a picture timetable every morning. Tell {child} before each change and show what comes next.",
        "who": "educator"
      },
      {
        "risk": "Moving from one activity to another is hard",
        "strategy": "Use a countdown and a transition object. Give {child} a job to do while moving.",
        "who": "educator"
      },
      {
        "risk": "{child} cannot make needs understood and gets frustrated",
        "strategy": "Use pictures, signs or {child}'s communication device. Give {child} time to answer. Never take the device away.",
        "who": "educator"
      },
      {
        "risk": "Sensory sensitivity (textures, food, clothes, light, smells)",
        "strategy": "Offer other choices without pressure. Let {child} watch first. Tell the parents what upset {child}.",
        "who": "educator"
      },
      {
        "risk": "A meltdown or shutdown",
        "strategy": "Stay calm and use few words. Reduce noise and demands. Keep {child} and others safe. Do not restrain. Give time to recover before talking about it.",
        "who": "educator"
      },
      {
        "risk": "{child} eats only a few foods",
        "strategy": "Offer the foods the parents list as safe, with new foods beside them and no pressure. Check allergies first.",
        "who": "educator_parent"
      },
      {
        "risk": "{child} needs help with toileting or personal care",
        "strategy": "Follow the routine the parents describe. Use pictures. Keep it private and calm.",
        "who": "educator"
      },
      {
        "risk": "Social play with other children is hard",
        "strategy": "Join in small steps. Use {child}'s interests to connect. Help the other children understand.",
        "who": "educator"
      },
      {
        "risk": "Unfamiliar adults or places",
        "strategy": "Visit first when possible. Show photos of new people and places. Let {child} watch before joining.",
        "who": "educator"
      },
      {
        "risk": "Repetitive movements or special interests",
        "strategy": "Allow them when safe. Use the interest as a bridge to other play.",
        "who": "educator"
      },
      {
        "risk": "{child} does not notice danger (roads, water, strangers)",
        "strategy": "Stay within arm's reach near danger. Teach one simple rule at a time with pictures.",
        "who": "educator"
      },
      {
        "risk": "Outings and excursions",
        "strategy": "Prepare {child} with a story or photos beforehand. Add an educator for the outing. Plan a calm space.",
        "who": "educator"
      },
      {
        "risk": "Therapy advice (speech, OT, other) is not shared",
        "strategy": "The parents share the therapist's strategies. The coordinator updates the plan.",
        "who": "parent"
      },
      {
        "risk": "A relief educator or assistant does not know what helps",
        "strategy": "Read this plan with every relief educator, assistant, volunteer or student before they work with {child}.",
        "who": "service"
      },
      {
        "risk": "The plan is out of date as {child} grows",
        "strategy": "Review the plan every 12 months and whenever something changes.",
        "who": "service"
      }
    ]
  },
  {
    "key": "additional_needs",
    "name": "Additional needs",
    "description": "Any other support need: speech, sensory, physical, developmental.",
    "comm": [
      {
        "who": "Educator",
        "will": "Will read {child}'s quick guide before each shift and use the same words and tools every day."
      },
      {
        "who": "Educator",
        "will": "Will tell the parents at pick-up how the day went, starting with what went well."
      },
      {
        "who": "Educator",
        "will": "Will tell the parents the same day about any incident or any new difficult situation."
      },
      {
        "who": "Supervisor",
        "will": "Will make sure every relief educator, assistant, volunteer or student reads {child}'s plan before working with {child}."
      },
      {
        "who": "Supervisor",
        "will": "Will review {child}'s plan with the educator at least once a year, and whenever something changes."
      },
      {
        "who": "Supervisor",
        "will": "Will update the plan after each new report from a professional, with the parents' written consent to share it."
      },
      {
        "who": "Parents",
        "will": "Will tell the educator about changes at home, in sleep, in food or in medication as soon as possible."
      },
      {
        "who": "Parents",
        "will": "Will give the service each new report or advice from a professional who supports {child}."
      },
      {
        "who": "Parents",
        "will": "Will tell the educator which words and tools work at home so the service can use them too."
      }
    ],
    "risks": [
      {
        "risk": "{child} is not understood and gets frustrated",
        "strategy": "Use picture cards. Give {child} time to answer. Give one instruction at a time.",
        "who": "educator"
      },
      {
        "risk": "Instructions are not followed at the same pace as the group",
        "strategy": "Show what to do. Break each task into small steps. Praise each step.",
        "who": "educator"
      },
      {
        "risk": "Spaces or equipment are hard to use (mobility, access)",
        "strategy": "Check the spaces before each activity. Adapt the equipment. Keep paths clear.",
        "who": "educator"
      },
      {
        "risk": "Fine or gross motor activities are hard",
        "strategy": "Offer adapted tools and other ways to take part. Never single {child} out.",
        "who": "educator"
      },
      {
        "risk": "Sensory discomfort (labels, noise, messy play)",
        "strategy": "Offer gloves or another choice. Let {child} watch first.",
        "who": "educator"
      },
      {
        "risk": "Hearing or vision aids are not at hand",
        "strategy": "Check at arrival that the aids are on and working. Keep spares and batteries in the bag.",
        "who": "educator_parent"
      },
      {
        "risk": "Other equipment (splints, communication device) is not at hand",
        "strategy": "The parents send it each day. The educator checks it at arrival and keeps it charged.",
        "who": "educator_parent"
      },
      {
        "risk": "{child} needs help with eating, drinking or personal care",
        "strategy": "Follow the routine the parents describe. Keep it private and respectful.",
        "who": "educator"
      },
      {
        "risk": "{child} is tired or in pain",
        "strategy": "Offer a rest. Watch for signs. Tell the parents the same day.",
        "who": "educator"
      },
      {
        "risk": "{child} reacts strongly because of the need",
        "strategy": "Stay calm. Look for the reason. Offer a calm space. Never punish.",
        "who": "educator"
      },
      {
        "risk": "{child} is left out of play",
        "strategy": "Adapt the game so {child} can join. Help the other children understand.",
        "who": "educator"
      },
      {
        "risk": "Outings and excursions",
        "strategy": "Check access and toilets beforehand. Add an educator if needed. Take the equipment {child} uses.",
        "who": "educator"
      },
      {
        "risk": "A change in therapy or professionals is not shared",
        "strategy": "The parents tell the educator. The coordinator updates the plan.",
        "who": "parent"
      },
      {
        "risk": "The parents' worries are not heard",
        "strategy": "A short chat at pick-up. A longer meeting when needed, with the coordinator.",
        "who": "service"
      },
      {
        "risk": "The move to school is near",
        "strategy": "Start preparing the year before with the parents and the school. Share the plan with the school only with the parents' written consent.",
        "who": "service"
      },
      {
        "risk": "A relief educator or assistant does not know what helps",
        "strategy": "Read this plan with every relief educator, assistant, volunteer or student before they work with {child}.",
        "who": "service"
      },
      {
        "risk": "The plan is out of date as {child} grows",
        "strategy": "Review the plan every 12 months and whenever something changes.",
        "who": "service"
      }
    ]
  },
  {
    "key": "speech_and_language",
    "name": "Speech and language",
    "description": "Delay or difficulty with speech, language or communication.",
    "comm": [
      {
        "who": "Educator",
        "will": "Will read {child}'s quick guide before each shift and use the same words and tools every day."
      },
      {
        "who": "Educator",
        "will": "Will tell the parents at pick-up how the day went, starting with what went well."
      },
      {
        "who": "Educator",
        "will": "Will tell the parents the same day about any incident or any new difficult situation."
      },
      {
        "who": "Supervisor",
        "will": "Will make sure every relief educator, assistant, volunteer or student reads {child}'s plan before working with {child}."
      },
      {
        "who": "Supervisor",
        "will": "Will review {child}'s plan with the educator at least once a year, and whenever something changes."
      },
      {
        "who": "Supervisor",
        "will": "Will update the plan after each new report from a professional, with the parents' written consent to share it."
      },
      {
        "who": "Parents",
        "will": "Will tell the educator about changes at home, in sleep, in food or in medication as soon as possible."
      },
      {
        "who": "Parents",
        "will": "Will give the service each new report or advice from a professional who supports {child}."
      },
      {
        "who": "Parents",
        "will": "Will tell the educator which words and tools work at home so the service can use them too."
      }
    ],
    "risks": [
      {
        "risk": "{child} is not understood and gets frustrated",
        "strategy": "Repeat back what you understood. Offer two choices. Use pictures or signs. Never pretend to understand.",
        "who": "educator"
      },
      {
        "risk": "{child} misses or misunderstands instructions",
        "strategy": "Say {child}'s name first. Use short sentences with a gesture or a picture. Check {child} has understood.",
        "who": "educator"
      },
      {
        "risk": "{child} finds group times and conversations hard to join",
        "strategy": "Keep groups small. Give {child} time to answer. Use pictures or props.",
        "who": "educator"
      },
      {
        "risk": "{child}'s needs are met without {child} having to ask",
        "strategy": "Wait and give {child} a chance to ask first. Model the word, then give the item.",
        "who": "educator"
      },
      {
        "risk": "The communication tool (pictures, signs, device) is not at hand",
        "strategy": "Keep it within {child}'s reach all day. The parents send it charged. Never take it away as a consequence.",
        "who": "educator_parent"
      },
      {
        "risk": "{child} gets frustrated and hits or throws",
        "strategy": "Name the feeling and give {child} the words or the picture. Offer a calm space.",
        "who": "educator"
      },
      {
        "risk": "Other children tease or copy {child}'s speech",
        "strategy": "Model kind talk. Teach the children to wait and to ask \"do you want…?\". Step in at once.",
        "who": "educator"
      },
      {
        "risk": "{child} cannot say when hurt, unwell or scared",
        "strategy": "Check in often. Watch for signs. Give {child} a picture or sign to say \"hurt\". Tell the parents the same day.",
        "who": "educator"
      },
      {
        "risk": "{child} feels pressure to speak fluently",
        "strategy": "Do not finish {child}'s sentences. Speak slowly. Show you are not in a hurry.",
        "who": "educator"
      },
      {
        "risk": "Hearing has not been checked",
        "strategy": "The parents share the latest hearing results with the service. Seat {child} near the educator, away from noise.",
        "who": "parent"
      },
      {
        "risk": "Noisy rooms make talking harder",
        "strategy": "Have a quiet corner for talking and reading. Reduce background noise at group times.",
        "who": "educator"
      },
      {
        "risk": "Speech therapy advice is not used at the service",
        "strategy": "The parents share the therapist's strategies. Use them in play. The coordinator updates the plan.",
        "who": "service"
      },
      {
        "risk": "A relief educator or assistant does not know what helps",
        "strategy": "Read this plan with every relief educator, assistant, volunteer or student before they work with {child}.",
        "who": "service"
      },
      {
        "risk": "The plan is out of date as {child} grows",
        "strategy": "Review the plan every 12 months and whenever something changes.",
        "who": "service"
      }
    ]
  },
  {
    "key": "sensory_processing",
    "name": "Sensory processing",
    "description": "Strong reactions to noise, touch, food, light or movement.",
    "comm": [
      {
        "who": "Educator",
        "will": "Will read {child}'s quick guide before each shift and use the same words and tools every day."
      },
      {
        "who": "Educator",
        "will": "Will tell the parents at pick-up how the day went, starting with what went well."
      },
      {
        "who": "Educator",
        "will": "Will tell the parents the same day about any incident or any new difficult situation."
      },
      {
        "who": "Supervisor",
        "will": "Will make sure every relief educator, assistant, volunteer or student reads {child}'s plan before working with {child}."
      },
      {
        "who": "Supervisor",
        "will": "Will review {child}'s plan with the educator at least once a year, and whenever something changes."
      },
      {
        "who": "Supervisor",
        "will": "Will update the plan after each new report from a professional, with the parents' written consent to share it."
      },
      {
        "who": "Parents",
        "will": "Will tell the educator about changes at home, in sleep, in food or in medication as soon as possible."
      },
      {
        "who": "Parents",
        "will": "Will give the service each new report or advice from a professional who supports {child}."
      },
      {
        "who": "Parents",
        "will": "Will tell the educator which words and tools work at home so the service can use them too."
      }
    ],
    "risks": [
      {
        "risk": "Loud or sudden noises distress {child}",
        "strategy": "Warn {child} before a loud noise. Offer ear defenders. Move noisy activities away.",
        "who": "educator"
      },
      {
        "risk": "Touch, textures or messy play upset {child}",
        "strategy": "Offer gloves, tools or another choice. Let {child} watch first. Never force {child} to touch.",
        "who": "educator"
      },
      {
        "risk": "Food textures, smells or tastes",
        "strategy": "Offer the foods the parents list as safe, with no pressure. Keep strong smells away from the table.",
        "who": "educator_parent"
      },
      {
        "risk": "Bright lights or busy rooms overwhelm {child}",
        "strategy": "Lower the lights where possible. Keep walls and tables calm. Offer a quiet corner.",
        "who": "educator"
      },
      {
        "risk": "{child} seeks movement, pressure or crashing",
        "strategy": "Offer safe ways: pushing, carrying, climbing, a squeeze or a blanket. Keep clear space around {child}.",
        "who": "educator"
      },
      {
        "risk": "{child} avoids movement, heights or feet off the ground",
        "strategy": "Let {child} choose. Offer lower equipment. Stay close. Praise each try.",
        "who": "educator"
      },
      {
        "risk": "{child} reaches overload",
        "strategy": "Take {child} to the calm space early. Use few words. Reduce demands. Do not restrain.",
        "who": "educator"
      },
      {
        "risk": "Hat, sunscreen, shoes or clothes are hard to accept",
        "strategy": "Offer a choice of hat and sunscreen. Try other textures. Keep sun safety: shade and a hat for outdoor play.",
        "who": "educator_parent"
      },
      {
        "risk": "Crowds, queues and transitions",
        "strategy": "Go first or last. Give a warning and a job. Offer headphones if {child} uses them.",
        "who": "educator"
      },
      {
        "risk": "Toilets and hand dryers (noise, echo)",
        "strategy": "Offer a towel instead of the dryer. Let {child} use the toilet when it is quiet.",
        "who": "educator"
      },
      {
        "risk": "Outings and excursions",
        "strategy": "Prepare {child} with photos beforehand. Take the sensory tools. Plan a quiet place.",
        "who": "educator"
      },
      {
        "risk": "The occupational therapist's advice is not used",
        "strategy": "The parents share the sensory plan. Use it in the daily routine. The coordinator updates the plan.",
        "who": "service"
      },
      {
        "risk": "A relief educator or assistant does not know what helps",
        "strategy": "Read this plan with every relief educator, assistant, volunteer or student before they work with {child}.",
        "who": "service"
      },
      {
        "risk": "The plan is out of date as {child} grows",
        "strategy": "Review the plan every 12 months and whenever something changes.",
        "who": "service"
      }
    ]
  },
  {
    "key": "emotional_wellbeing_and_behaviour",
    "name": "Emotional wellbeing and behaviour",
    "description": "Anxiety, separation, strong emotions, or behaviour that needs support. Trauma-informed.",
    "comm": [
      {
        "who": "Educator",
        "will": "Will read {child}'s quick guide before each shift and use the same words and tools every day."
      },
      {
        "who": "Educator",
        "will": "Will tell the parents at pick-up how the day went, starting with what went well."
      },
      {
        "who": "Educator",
        "will": "Will tell the parents the same day about any incident or any new difficult situation."
      },
      {
        "who": "Supervisor",
        "will": "Will make sure every relief educator, assistant, volunteer or student reads {child}'s plan before working with {child}."
      },
      {
        "who": "Supervisor",
        "will": "Will review {child}'s plan with the educator at least once a year, and whenever something changes."
      },
      {
        "who": "Supervisor",
        "will": "Will update the plan after each new report from a professional, with the parents' written consent to share it."
      },
      {
        "who": "Parents",
        "will": "Will tell the educator about changes at home, in sleep, in food or in medication as soon as possible."
      },
      {
        "who": "Parents",
        "will": "Will give the service each new report or advice from a professional who supports {child}."
      },
      {
        "who": "Parents",
        "will": "Will tell the educator which words and tools work at home so the service can use them too."
      }
    ],
    "risks": [
      {
        "risk": "{child} is very upset at drop-off",
        "strategy": "Use the same goodbye every day. Keep it short and warm. Send a message to the parents when {child} has settled.",
        "who": "educator_parent"
      },
      {
        "risk": "{child} has strong anxiety or panic",
        "strategy": "Stay close and calm. Name the feeling. Use breathing, a comfort object or the calm space.",
        "who": "educator"
      },
      {
        "risk": "{child} has outbursts or hurts others",
        "strategy": "Keep everyone safe. Stay calm and use few words. Do not punish. Talk about it later, when {child} is calm.",
        "who": "educator"
      },
      {
        "risk": "{child} withdraws or goes quiet",
        "strategy": "Stay near without pressure. Offer a quiet activity. Tell the parents if it lasts.",
        "who": "educator"
      },
      {
        "risk": "Something reminds {child} of a past event",
        "strategy": "Learn the triggers from the parents. Avoid them where possible. Respond with calm and safety, not demands.",
        "who": "educator_parent"
      },
      {
        "risk": "Change of educator or a relief educator",
        "strategy": "Prepare {child} with a photo and a name. The usual educator introduces the new one.",
        "who": "service"
      },
      {
        "risk": "Conflicts with other children",
        "strategy": "Stay close. Give {child} the words. Praise good play. Tell the parents about incidents the same day.",
        "who": "educator"
      },
      {
        "risk": "{child} cannot name feelings",
        "strategy": "Use feelings pictures and stories. Name feelings during play.",
        "who": "educator"
      },
      {
        "risk": "{child} hurts self",
        "strategy": "Stay with {child}. Keep {child} safe. Tell the parents and the coordinator the same day.",
        "who": "educator"
      },
      {
        "risk": "{child} has poor sleep or is tired",
        "strategy": "The parents tell the educator about sleep. Offer a rest. Lower demands on tired days.",
        "who": "educator_parent"
      },
      {
        "risk": "Educators respond in different ways",
        "strategy": "Everyone uses the same words and steps from this plan. Share what works at team meetings.",
        "who": "service"
      },
      {
        "risk": "Advice from a psychologist or counsellor is not in the plan",
        "strategy": "The parents give each new report or advice. The coordinator updates the plan with their consent.",
        "who": "service"
      },
      {
        "risk": "A child protection concern",
        "strategy": "Follow the service's child protection policy and reporting obligations at once. Do not wait for the plan.",
        "who": "service"
      },
      {
        "risk": "A relief educator or assistant does not know what helps",
        "strategy": "Read this plan with every relief educator, assistant, volunteer or student before they work with {child}.",
        "who": "service"
      },
      {
        "risk": "The plan is out of date as {child} grows",
        "strategy": "Review the plan every 12 months and whenever something changes.",
        "who": "service"
      }
    ]
  },
  {
    "key": "physical_disability_or_mobility",
    "name": "Physical disability or mobility",
    "description": "Difficulty moving, using the body or getting around; use of equipment.",
    "comm": [
      {
        "who": "Educator",
        "will": "Will read {child}'s quick guide before each shift and use the same words and tools every day."
      },
      {
        "who": "Educator",
        "will": "Will tell the parents at pick-up how the day went, starting with what went well."
      },
      {
        "who": "Educator",
        "will": "Will tell the parents the same day about any incident or any new difficult situation."
      },
      {
        "who": "Supervisor",
        "will": "Will make sure every relief educator, assistant, volunteer or student reads {child}'s plan before working with {child}."
      },
      {
        "who": "Supervisor",
        "will": "Will review {child}'s plan with the educator at least once a year, and whenever something changes."
      },
      {
        "who": "Supervisor",
        "will": "Will update the plan after each new report from a professional, with the parents' written consent to share it."
      },
      {
        "who": "Parents",
        "will": "Will tell the educator about changes at home, in sleep, in food or in medication as soon as possible."
      },
      {
        "who": "Parents",
        "will": "Will give the service each new report or advice from a professional who supports {child}."
      },
      {
        "who": "Parents",
        "will": "Will tell the educator which words and tools work at home so the service can use them too."
      }
    ],
    "risks": [
      {
        "risk": "Spaces, paths or play areas are hard to use",
        "strategy": "Check access before each activity. Keep paths clear. Adapt the equipment or the activity.",
        "who": "educator"
      },
      {
        "risk": "Lifting, transfers or positioning",
        "strategy": "Use the method the parents or the therapist show, and the equipment. Never lift alone if the plan says two. Two trained educators when required.",
        "who": "educator"
      },
      {
        "risk": "Wheelchair, walker, orthotics or splints are not at hand or not working",
        "strategy": "The parents send what {child} uses. Check it at arrival and keep it within reach.",
        "who": "educator_parent"
      },
      {
        "risk": "{child} falls",
        "strategy": "Clear space. Soft surfaces where possible. Stay close during active play. Write down every fall and tell the parents.",
        "who": "educator"
      },
      {
        "risk": "{child} is tired or in pain",
        "strategy": "Offer rests. Watch for signs. Tell the parents the same day.",
        "who": "educator"
      },
      {
        "risk": "Toileting and personal care",
        "strategy": "Follow the routine the parents describe. Keep it private and respectful. Follow the service's policy on who helps.",
        "who": "educator"
      },
      {
        "risk": "Emergency evacuation",
        "strategy": "Write {child}'s evacuation plan: who helps, which route, which equipment. Practise it with every drill.",
        "who": "service"
      },
      {
        "risk": "Outdoor surfaces (sand, grass, slopes)",
        "strategy": "Offer a firm path. Check the surface before play. Stay close on slopes and steps.",
        "who": "educator"
      },
      {
        "risk": "Fine motor tasks are hard",
        "strategy": "Offer adapted tools. Give more time. Never do it for {child} without asking.",
        "who": "educator"
      },
      {
        "risk": "{child} cannot join the play",
        "strategy": "Adapt the game. Place the activity at {child}'s level. Help the other children include {child}.",
        "who": "educator"
      },
      {
        "risk": "Outings, transport and excursions",
        "strategy": "Check access, toilets and transport beforehand. Add an educator if needed. Take the equipment.",
        "who": "educator"
      },
      {
        "risk": "The physiotherapist's or therapist's program is not followed",
        "strategy": "The parents share the exercises. Use them in play when it is safe. The coordinator updates the plan.",
        "who": "service"
      },
      {
        "risk": "Relief educators do not know the equipment or the transfers",
        "strategy": "Show every relief educator and assistant how to use the equipment before they work with {child}.",
        "who": "service"
      },
      {
        "risk": "The move to school is near",
        "strategy": "Start preparing the year before with the parents and the school. Share the plan only with the parents' written consent.",
        "who": "service"
      },
      {
        "risk": "The plan is out of date as {child} grows",
        "strategy": "Review the plan every 12 months and whenever something changes. Equipment often changes as {child} grows.",
        "who": "service"
      }
    ]
  },
  {
    "key": "hearing_or_vision",
    "name": "Hearing or vision",
    "description": "Hearing loss, vision loss or use of hearing aids or glasses.",
    "comm": [
      {
        "who": "Educator",
        "will": "Will read {child}'s quick guide before each shift and use the same words and tools every day."
      },
      {
        "who": "Educator",
        "will": "Will tell the parents at pick-up how the day went, starting with what went well."
      },
      {
        "who": "Educator",
        "will": "Will tell the parents the same day about any incident or any new difficult situation."
      },
      {
        "who": "Supervisor",
        "will": "Will make sure every relief educator, assistant, volunteer or student reads {child}'s plan before working with {child}."
      },
      {
        "who": "Supervisor",
        "will": "Will review {child}'s plan with the educator at least once a year, and whenever something changes."
      },
      {
        "who": "Supervisor",
        "will": "Will update the plan after each new report from a professional, with the parents' written consent to share it."
      },
      {
        "who": "Parents",
        "will": "Will tell the educator about changes at home, in sleep, in food or in medication as soon as possible."
      },
      {
        "who": "Parents",
        "will": "Will give the service each new report or advice from a professional who supports {child}."
      },
      {
        "who": "Parents",
        "will": "Will tell the educator which words and tools work at home so the service can use them too."
      }
    ],
    "risks": [
      {
        "risk": "Hearing aids, implants or glasses are not on or not working",
        "strategy": "Check at arrival. Keep spare batteries and a case in the bag. Tell the parents if anything is lost or broken.",
        "who": "educator_parent"
      },
      {
        "risk": "{child} cannot hear or see the educator",
        "strategy": "Sit {child} close, with light on your face. Say {child}'s name first. Face {child} and speak clearly.",
        "who": "educator"
      },
      {
        "risk": "Background noise makes hearing hard",
        "strategy": "Reduce noise. Use a quiet corner for talking and stories.",
        "who": "educator"
      },
      {
        "risk": "Visual or hearing alerts are missed",
        "strategy": "Use gestures, light signals or a touch on the shoulder. Check {child} has seen or heard the signal.",
        "who": "educator"
      },
      {
        "risk": "Obstacles in the yard or rooms",
        "strategy": "Keep furniture and equipment in the same place. Tell {child} before anything is moved.",
        "who": "educator"
      },
      {
        "risk": "{child} is startled by touch",
        "strategy": "Say {child}'s name and say what you are about to do before you touch.",
        "who": "educator"
      },
      {
        "risk": "Other children do not know how to help",
        "strategy": "Teach the children simple ways to include {child}: say the name first, face {child}, share the toys.",
        "who": "educator"
      },
      {
        "risk": "Stories and activities are hard to follow",
        "strategy": "Use big pictures, touch objects and clear words. Describe what is happening.",
        "who": "educator"
      },
      {
        "risk": "Outings and excursions",
        "strategy": "Visit first when possible. Describe the place. Stay close in crowds.",
        "who": "educator"
      },
      {
        "risk": "Safety in an emergency",
        "strategy": "Agree with the parents how {child} will know about an alarm and how an educator will bring {child} out. Practise it.",
        "who": "service"
      },
      {
        "risk": "Advice from a specialist is not in the plan",
        "strategy": "The parents share the specialist's advice. The coordinator updates the plan.",
        "who": "service"
      },
      {
        "risk": "A relief educator or assistant does not know what helps",
        "strategy": "Read this plan with every relief educator, assistant, volunteer or student before they work with {child}.",
        "who": "service"
      },
      {
        "risk": "The plan is out of date as {child} grows",
        "strategy": "Review the plan every 12 months and whenever something changes.",
        "who": "service"
      }
    ]
  },
  {
    "key": "developmental_delay",
    "name": "Developmental delay",
    "description": "Global developmental delay, Down syndrome, or learning at a slower pace.",
    "comm": [
      {
        "who": "Educator",
        "will": "Will read {child}'s quick guide before each shift and use the same words and tools every day."
      },
      {
        "who": "Educator",
        "will": "Will tell the parents at pick-up how the day went, starting with what went well."
      },
      {
        "who": "Educator",
        "will": "Will tell the parents the same day about any incident or any new difficult situation."
      },
      {
        "who": "Supervisor",
        "will": "Will make sure every relief educator, assistant, volunteer or student reads {child}'s plan before working with {child}."
      },
      {
        "who": "Supervisor",
        "will": "Will review {child}'s plan with the educator at least once a year, and whenever something changes."
      },
      {
        "who": "Supervisor",
        "will": "Will update the plan after each new report from a professional, with the parents' written consent to share it."
      },
      {
        "who": "Parents",
        "will": "Will tell the educator about changes at home, in sleep, in food or in medication as soon as possible."
      },
      {
        "who": "Parents",
        "will": "Will give the service each new report or advice from a professional who supports {child}."
      },
      {
        "who": "Parents",
        "will": "Will tell the educator which words and tools work at home so the service can use them too."
      }
    ],
    "risks": [
      {
        "risk": "Activities are too hard or too fast",
        "strategy": "Break each activity into small steps. Show, then help, then let {child} try. Praise each step.",
        "who": "educator"
      },
      {
        "risk": "{child} does not understand routines",
        "strategy": "Use the same routine and the same words every day. Use a picture timetable.",
        "who": "educator"
      },
      {
        "risk": "{child} does not notice danger",
        "strategy": "Stay within arm's reach near water, roads and heights. Teach one simple rule at a time.",
        "who": "educator"
      },
      {
        "risk": "{child} has trouble communicating",
        "strategy": "Use pictures, signs and simple words. Give {child} time to answer.",
        "who": "educator"
      },
      {
        "risk": "Eating and swallowing difficulty",
        "strategy": "Follow the advice of the speech pathologist or dietitian. Seat {child} upright. Supervise every meal.",
        "who": "educator"
      },
      {
        "risk": "Toilet learning and personal care",
        "strategy": "Follow the routine the parents describe. Give time. Never show frustration.",
        "who": "educator_parent"
      },
      {
        "risk": "{child} is tired easily",
        "strategy": "Offer rests. Mix active and quiet times. Tell the parents about unusually tired days.",
        "who": "educator"
      },
      {
        "risk": "{child} plays alone or is left out",
        "strategy": "Join in small steps. Pair {child} with a kind child. Adapt the game.",
        "who": "educator"
      },
      {
        "risk": "{child} wants independence",
        "strategy": "Let {child} try first. Offer help in small steps. Praise the effort.",
        "who": "educator"
      },
      {
        "risk": "Outings and excursions",
        "strategy": "Prepare {child} with photos. Add an educator. Stay close.",
        "who": "educator"
      },
      {
        "risk": "Therapy advice (speech, occupational, physiotherapy) is not used",
        "strategy": "The parents share it. Use the strategies in play. The coordinator updates the plan.",
        "who": "service"
      },
      {
        "risk": "The move to school is near",
        "strategy": "Start preparing the year before with the parents and the school. Share the plan only with the parents' written consent.",
        "who": "service"
      },
      {
        "risk": "A relief educator or assistant does not know what helps",
        "strategy": "Read this plan with every relief educator, assistant, volunteer or student before they work with {child}.",
        "who": "service"
      },
      {
        "risk": "The plan is out of date as {child} grows",
        "strategy": "Review the plan every 12 months and whenever something changes.",
        "who": "service"
      }
    ]
  },
  {
    "key": "general",
    "name": "General",
    "description": "Anything that does not fit the others. The coordinator adds the child's own rows.",
    "comm": [
      {
        "who": "Educator",
        "will": "Will read {child}'s quick guide before each shift and use the same words and tools every day."
      },
      {
        "who": "Educator",
        "will": "Will tell the parents at pick-up how the day went, starting with what went well."
      },
      {
        "who": "Educator",
        "will": "Will tell the parents the same day about any incident or any new difficult situation."
      },
      {
        "who": "Supervisor",
        "will": "Will make sure every relief educator, assistant, volunteer or student reads {child}'s plan before working with {child}."
      },
      {
        "who": "Supervisor",
        "will": "Will review {child}'s plan with the educator at least once a year, and whenever something changes."
      },
      {
        "who": "Supervisor",
        "will": "Will update the plan after each new report from a professional, with the parents' written consent to share it."
      },
      {
        "who": "Parents",
        "will": "Will tell the educator about changes at home, in sleep, in food or in medication as soon as possible."
      },
      {
        "who": "Parents",
        "will": "Will give the service each new report or advice from a professional who supports {child}."
      },
      {
        "who": "Parents",
        "will": "Will tell the educator which words and tools work at home so the service can use them too."
      }
    ],
    "risks": [
      {
        "risk": "A situation that is hard for {child} and what {child} does",
        "strategy": "Write it here with the parents. Note what you see, not what you think.",
        "who": "educator_parent"
      },
      {
        "risk": "{child} is not understood",
        "strategy": "Use pictures, signs or simple words. Give {child} time to answer.",
        "who": "educator"
      },
      {
        "risk": "Safety (yard, water, roads, outings)",
        "strategy": "Say where {child} needs an adult close and when.",
        "who": "educator"
      },
      {
        "risk": "Routine and changes",
        "strategy": "Use a picture timetable. Warn {child} before a change.",
        "who": "educator"
      },
      {
        "risk": "Noise, touch or crowds upset {child}",
        "strategy": "Offer a quiet corner and a choice. Let {child} watch first.",
        "who": "educator"
      },
      {
        "risk": "Play with other children",
        "strategy": "Join in small steps. Adapt the game. Help the other children understand.",
        "who": "educator"
      },
      {
        "risk": "Eating, toileting or personal care",
        "strategy": "Follow the routine the parents describe. Keep it private and respectful.",
        "who": "educator"
      },
      {
        "risk": "{child} reaches overload",
        "strategy": "Go to the calm space. Use few words. Reduce demands. Do not restrain.",
        "who": "educator"
      },
      {
        "risk": "Advice from a professional is not in the plan",
        "strategy": "The parents give each new report. The coordinator updates the plan with their consent.",
        "who": "service"
      },
      {
        "risk": "What works at home and at the service is different",
        "strategy": "A short chat at pick-up. Use the same words and tools.",
        "who": "educator_parent"
      },
      {
        "risk": "A relief educator or assistant does not know what helps",
        "strategy": "Read this plan with every relief educator, assistant, volunteer or student before they work with {child}.",
        "who": "service"
      },
      {
        "risk": "The plan is out of date as {child} grows",
        "strategy": "Review the plan every 12 months and whenever something changes.",
        "who": "service"
      }
    ]
  }
];
