'use strict';
(function(root){
 const wishes={
  mum:'May this Christmas wrap you in the same warmth and love you give so generously. You are cherished more than words can say. Wishing you peace, laughter and the loveliest memories.',
  dad:'May your Christmas be filled with peace, renewed strength, laughter and the joy of having family close. Your presence means so much, and you are deeply loved.',
  martha:'May your Christmas sparkle with happiness, beautiful surprises and moments that make you laugh until your cheeks hurt. You are a wonderful part of our family.',
  wilfred:'May your Christmas bring big laughs, fresh adventures, good health and countless reasons to smile. We are so glad to share this season with you.',
  lilian:'You are my favourite person to share the little things with. May our Christmas be full of laughter, warmth, sweet surprises and even more memories together.',
  alexander:'Here’s to the joy of bringing the people you love together. May this Christmas bring you peace, laughter and beautiful new memories.'
 };
 function wish(name){return wishes[String(name).trim().toLowerCase()]||'May your Christmas be full of joy, good health, love and laughter. Wherever we are, we have a home in one another. You are loved and most welcome here.'}
 function invitation(name,link){return '🎄💌 A CHRISTMAS INVITATION FOR '+name.toUpperCase()+' 💌🎄\n\nDear '+name+',\n\n'+wish(name)+'\n\nI made Holly & Home especially for our family — a cozy place to chat, revisit our photographs, laugh, play games and make new memories together. Come join us!\n\n✨ Open your personal invitation:\n'+link+'\n\nChoose your own username and password. This link is just for you, can be used once and expires in 7 days.\n\nWith lots of love,\nAlexander ❤️';}
 function group(cards){return '🎄❤️ MERRY CHRISTMAS, MY BEAUTIFUL FAMILY! ❤️🎄\n\nI have made us our very own Christmas home, Holly & Home! Let’s fill it with laughter, memories, messages, games and a little friendly competition. 🏆\n\nYour personal invitations are below. Please open ONLY the one with your name, choose your username and password, and come on in. Each link works once and expires in 7 days. Please do not forward these links.\n\n'+cards.map(c=>'💌 '+c.label+'\n'+wish(c.label)+'\n'+c.link).join('\n\n')+'\n\nI can’t wait to have us all together.\nWith love, Alexander ❤️';}
 const data={wish,invitation,group};
 if(typeof module!=='undefined'&&module.exports)module.exports=data;else root.HollyGreetings=data;
})(typeof window!=='undefined'?window:globalThis);
