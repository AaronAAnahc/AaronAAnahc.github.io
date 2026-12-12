---
id: villageragent
lang: en
title: "VillagerAgent"
subtitle: "How Minecraft villagers learn to work together"
description: "Follow a missing tool through a Minecraft village to see how villagers choose work, remember places, share supplies, and respond to danger."
github: "https://github.com/AaronAAnahc/MinecraftMod-VillagerAgent"
tech: "Java"
cover: "/projects/villageragent/cover.png"
order: 1
---

Suppose a miner needs a pickaxe and a toolsmith across the village has one to spare. How do they find each other? In VillagerAgent, a Minecraft mod, the miner can walk to the village notice board and ask for any usable pickaxe. The toolsmith has to visit the board to learn about the request. Even then, the pickaxe is still in the toolsmith’s pocket. Getting it into the miner’s hands takes a meeting, and quite a bit can happen on the walk over.

## The villager loop runs at two speeds

Watch a farmer walking towards a field. Its position changes every game tick, but the field only needs to be rediscovered occasionally. On the server, `VillagerAgentManager` visits each loaded adult agent every tick. It updates fatigue and navigation, runs a slower thinking pass when the configured interval comes due, then processes the villager’s goals. The thinking pass refreshes observations and opportunities. Between passes, the active skill keeps walking, tending a crop or collecting the drops. If the chunk unloads, the manager skips that villager until it loads again.

## How Utility AI picks a goal

At a decision point, `GoalScheduler` scores the goals the villager can run. Each skill supplies its own estimate of the opportunity. Farming gains weight when the farmer knows a field or sees mature crops. Socializing gains weight the longer a villager has gone without a chat, but scores zero if nobody is available.

**Utility = effective priority × goal weight × skill opportunity × recency factor.** The last factor temporarily reduces the score of an activity the villager recently finished. For ordinary goals the scheduler makes a weighted draw. If farming scores 6 and chatting scores 2, and those are the only candidates, the farmer has a 75% chance of heading for the field. Wandering enters the draw when there is no purposeful work to do.

The farmer keeps its choice while walking to the field. Finishing a crop opens a 30-tick window in which another task, such as a booked delivery, can take over. Lumberjacks yield after collecting a felled tree’s drops, miners after finishing a block. Emergencies can interrupt committed work, and curfew or exhaustion can send a villager to bed. That is why the toolsmith may have to wait for the farmer to finish one crop, but rarely for the entire field.

## What one villager knows

A villager sees a narrow slice of the world in front of it and remembers significant places by chunk. A lumberjack can return to an area where it remembers logs, then look for a tree to fell. Beds anchor a separate index of buildings, so the mod can associate a bed with the room around it. At bedtime, a villager tries its own bed first and can claim another available bed for the walk there.

These memories differ from one resident to the next. When two villagers stop to chat, there is a chance the speaker passes along one resource location the listener lacks. A farmer who has never visited a particular field can therefore come away from a conversation knowing where it is. Other residents still have to discover it or hear about it themselves.

## How a village becomes a community

Residents join a village associated with a generated Minecraft village structure and keep that affiliation when they travel. Each village has its own notice board. Right-click it and you can see who needs supplies, what stock residents can share and which deliveries are underway. Villagers work from the information they gathered on their last visit, so a need can go unanswered even when somebody nearby has exactly the right item.

Back at the board, the toolsmith can claim the miner’s request once the tool is in hand. The toolsmith walks towards the miner, who can join the meeting at a break in its work. When they stand within three blocks and can see each other, the toolsmith tosses the pickaxe across. If danger breaks up the meeting before the throw, the request reopens. The miner checks its actual inventory to find out whether it can get back to work.

![Two villagers meet and exchange items in Minecraft.](/projects/villageragent/cover.png)

## How an HTN turns a shortage into work

Once the miner needs a pickaxe, there is a second decision to make. How can this particular villager get one? Item acquisition uses a bounded **hierarchical task network (HTN)**. The root task describes an outcome in the world, such as having a usable pickaxe in inventory. The executor looks up methods that can produce an acceptable item, checks their prerequisites and estimates the remaining work. Travel, missing ingredients and previous failures all affect which method it tries.

Consider the crafting route for a villager with the right recipe and skill. Missing sticks become a child acquisition task. Making sticks can in turn require planks. A three-by-three recipe also needs a real crafting table, so the villager can look for one or make and place its own. Each child hands control back to its parent. Progress has observable evidence, such as getting closer to the table, completing a recipe step or gaining the required item. If a route stalls, the executor can try another feasible method at a safe stopping point. Planks already made remain in the inventory for the next attempt.

Requesting supplies is another method for the same root task. Its steps take the miner to the board, post the shortage, wait for a provider and check the inventory after the exchange. This is where the two villagers’ plans meet. The toolsmith can finish a delivery, but the miner’s acquisition only succeeds when the tool actually arrives.

## Sequences and scheduled tasks

Suppose a villager invites a neighbour to walk to the village centre, eat and chat at noon. **Order** and **time** are separate parts of that promise. A `sequence` holds up to eight steps under one goal. Each step uses its ordinary skill, and the sequence stores the index of the current step. An emergency during the walk can interrupt it. When the plan resumes, the villager picks up at the walk. A plain sequence stops when a step cannot succeed; a group activity can wait for late guests, retry a step and eventually skip it so the others can carry on.

The appointment supplies the clock. Before noon its selection weight is zero. Once due, it takes precedence over ordinary work when the villager is free or reaches a yield point. A start-by deadline lets an unstarted appointment expire. A separate end time lets the guests stay together after the last step, looking at one another and chatting until it is time to leave.

An optional language model can propose such a plan during conversation or reflection. The server resolves names and times, validates the proposed steps against a catalogue of supported goals, and puts accepted plans through the same scheduler as everyday work. The host walks to each invitee. Guests can decline, and the host joins a shared activity once someone accepts.

## When work is interrupted

Professions give that chain a division of labour. Lumberjacks gather timber, miners extract exposed ore, and builders place beds and construct houses. Work depends on what residents can reach, carry and make. Even an alarm depends on who is close enough to help. A threatened resident can call its own village for support, and armed neighbours must reach the scene in sufficient strength before they charge. When the danger passes, suspended work can resume, including the unfinished business of getting a miner its pickaxe.

![Villagers rally and fight together in Minecraft.](/projects/villageragent/battle.gif)

[Explore the project and its documentation](https://github.com/AaronAAnahc/MinecraftMod-VillagerAgent)
