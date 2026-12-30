---
retired: true
title: 'Quick Tip: Turning Off Your Mac Dashboard'
author: Jordan Shirkman
type: post
date: 2014-06-23T09:00:19+00:00
slug: /quick-tip-dashboard/
categories:
  - Technology
tags:
  - quick tip

---
_This is a new segment of tips I’ll publish each Tuesday that only take a minute to read and implement. Kudos to one of my favorite websites, [The Sweet Setup](http://thesweetsetup.com/category/quick-tip/) for their [quick tips](http://thesweetsetup.com/category/quick-tip/) and inspiration for these posts._

[![QuickTip wordmark, with blue lightning bolts among the letters.](/images/quick-tip-logo.jpeg)](https://jshirk.com/blog/quick-tip-dashboard/)

The Mac Dashboard (the screen to the left of all your other screens that has widgets you can add to it) has become a ghost town. I’ve almost seen a tumbleweed roll across mine. Since I have an affinity for getting rid of stuff I don’t need, I dug into how to nix the Dashboard.

![A Mac Dashboard with small calendar and weather widgets in the upper left.](/images/dashboard.jpeg) 

It’s fairly simple, and you can do it too! My thanks to [HowToGeek](https://www.howtogeek.com/) for this info.

  1. Open Terminal on your Mac
  2. Copy this code

     ```bash
     defaults write com.apple.dashboard mcx-disabled -boolean YES && killall Dock
     ```

  3. Paste that code into Terminal and press enter
  4. Say, _“Hasta la vista, Dashboard!”_

If you want to bring back that wretched space, just copy and paste this code into Terminal and crunch enter

```bash
defaults write com.apple.dashboard mcx-disabled -boolean NO && killall Dock
```

Dashboard–boom, roasted.

One last tip–if you are using a text expansion tool (which I [highly recommend](https://jshirk.com/blog/text-expander/)), I use the shortcut _xdashoff_ to save the script above that kills the Dashboard. I use _xdashon_ as the shortcut for the script that turns the Dashboard back on, making it very easy to turn it off and on as you please.

If you want to see a screencast of me turning the dashboard off and on, you can check it out [here](https://www.screenmailer.com/v/Mbsgn3KPaD8).
