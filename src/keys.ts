// The lower row plays the bass octave. A starts on middle C.
export const naturals = [48,50,52,53,55,57,59,60,62,64,65,67,69,71,72,74,76]
export const letters = ['Z','X','C','V','B','N','M','A','S','D','F','G','H','J','K','L',';']
export const shortcuts:Record<string,number> = Object.fromEntries(letters.map((letter,i)=>[letter.toLowerCase(),naturals[i]]))
Object.assign(shortcuts, {w:61,e:63,t:66,y:68,u:70,o:73,p:75})
export const sharps = naturals.flatMap((n,i)=>naturals[i+1]-n===2 ?
 [{n:n+1,i:i+1+[-.08,.08,0,-.1,0,.1,0][i%7]}]:[])
