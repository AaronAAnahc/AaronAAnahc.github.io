---
id: villageragent-progress
lang: en
title: "Villager Agent: A Progress Review"
description: "A miner breaks his pickaxe and a farmer makes him a new one. How come I still can’t order a Mending book from the librarian?"
date: "2026-12-05"
cover: /projects/villageragent/cover.png
video: /projects/villageragent/chain.mp4
---

I’ve been working on this project on and off for about half a year now. I started from scratch, got quite a lot done and ran into quite a lot of problems. I’ve been going through my projects lately for job applications and figured it was about time I wrote this one up. So here we are.

How did I end up making a Minecraft mod in the first place? One day it occurred to me that you could probably do that whole AI agent town thing in Minecraft. I wanted to play it, so I went looking for a mod.

I found plenty of villagers you could talk to who’d remember things you’d said. I also found mods with all sorts of rules for how a village works. What I wanted was a bunch of villagers living together, each with a language model, forming a little society that would actually be fun to play in. If that mod was out there, I couldn’t find it.

So I thought, how about I try making one myself?

The idea from the start was that I could leave the village alone and it would take care of itself and keep growing. The villagers would get to know each other over time, and I could get to know them too. And if I was going to the trouble of running a language model, what it said ought to have some bearing on what the villager actually did next.

## Present

One thing I’m pretty happy about is that I’ve rewritten the whole villager AI, from how villagers get tasks to how they carry them out.

Adult villagers in vanilla Minecraft have a daily schedule. They mostly do the same things at the same times every day. I figured that if I wanted them to feel like real people, they ought to be able to decide what they felt like doing and when.

Now a villager can get a task from their profession, something that happens in the game, or the language model. Some tasks are one-offs, and others are daily chores they can repeat.

Tilling a field, butchering livestock, mining and chopping down trees all involve a bunch of smaller steps, like finding a target, figuring out how to get there and interacting with it. Take chopping down a tree. First you have to find one and walk over to it. What if the path gets blocked halfway there? What if you finally get there and somebody else has already chopped it down?

If I handled all that separately for every job, I’d end up writing a big, messy loop for each one, constantly checking which step the villager was on and whether they could keep going. So I used a hierarchical task network (HTN) to break each job down into smaller tasks until I got to individual actions like moving, interacting with something or breaking a block. That way, chopping down a tree and mining ore can share the same pathfinding logic.

Take the video above. A miner’s digging away and his pickaxe breaks.

Well, now he’s got another job. He needs to get a pickaxe. I wrote a simple trading system so that when villagers are missing something they need for a task, one option is to put up a request on a trade board and wait for someone to take it.

In the video, a farmer takes the order. Why a farmer? He happens to be interested in mining and he’s already unlocked the pickaxe recipe. So he makes one, goes over to the miner and hands it to him. The miner gets back to work.

What did the language model do here? You can actually get through that entire exchange without one. There are rules for when to go for a walk or start work. If a job falls through because something’s missing, that can trigger a task to go get it. Most of the practical stuff works much the same way.

What I’d like the model to do is let the farmer ask the miner if he wants to meet somewhere for dinner tonight. They agree on a time and a place, and come evening they both actually turn up. Do they need to have dinner together? Of course they don’t. I think a society of agents needs quite a few of these completely unnecessary things.

## Future

Which leaves me in a slightly awkward position. My villagers have plenty to do. What about me?

I walk into a village, see what people have, trade a few things and leave. Sometimes I’d have been better off playing vanilla. I took out vanilla trading, so a villager has to actually get hold of an item before they can trade it to me. Where am I going to find someone who happens to have diamond gear or tools lying around? What are the odds the librarian has the exact enchanted book I want?

I wouldn’t call the mod fun yet. The first time you see villagers you wrote looking after themselves and going off to chat with each other, it’s pretty exciting. They feel like real people for a moment. Then you’re standing there watching two villagers chat, which, honestly, is a lot less exciting.

For one thing, I still haven’t got the relationships I had in mind working. Say a villager loses someone in his family. Would he be so upset he could barely get any work done for the next few days? The way things work now, I suspect the next time I call the model he’ll go right back to diligently doing his job.

Here’s one I’d really like to see. Suppose I sneak a villager out of town in a minecart. Would someone eventually think, hang on, I haven’t seen him in ages? Would they suspect somebody had quietly killed him? Could they even work out that I was the one who carted him off?

There’s only so much of a villager’s memory I can fit into each call to the model. Keeping track of who everyone knows and how they’ve been getting along is hard enough. And before anyone can wonder where their friend went, it has to occur to them that they haven’t seen him lately. Maybe that’s a long-term memory problem. Maybe I can call a language model as many times as I like and still never get one villager to genuinely care about another. I haven’t figured that one out.

As for what I’d like to do as a player, I have a very specific request. I want a Mending book.

I go to the librarian. He doesn’t have one. Fine, can I order one? We haggle a bit, settle on a price and I put down a deposit. He figures out how to get me a copy. A few days later I come back, pay the balance and pick up my book. At least now I know exactly why I’m heading back to that village. Is my book ready yet?

Of course, I still have to figure out how a librarian would make a Mending book, and how everyone else would make the things you’d order from them. How much should the deposit be? What if he’s already made the book and I decide it’s too expensive and wander off? What if I take the book and still owe him money? Is he going to come looking for me?

Well, I’ve still got a long way to go with this one. I’ll keep squeezing in time to work on it whenever I can.

[VillagerAgent project page](/projects/villageragent/)
