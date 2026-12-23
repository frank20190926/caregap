'use strict';
// Hand-authored combinations. No listing names, text, images or record keys.
const SyntheticProfiles = (() => {
  const traits=[
    [1,3,3,1,1],[2,6,1,1,1],[1,24,1,2,2],[2,2,2,2,1],[1,9,1,1,1],
    [2,18,1,1,1],[1,5,1,1,1],[2,48,1,2,1],[1,2,1,1,2],[2,10,1,1,1],
    [1,16,2,1,1],[2,36,1,2,1],[1,7,1,1,1],[2,4,2,1,1],[1,72,1,2,2],
    [2,8,1,1,1],[1,12,1,1,1],[2,5,1,1,1],[1,3,2,2,1],[2,60,1,2,1]
  ];
  function make(i,tuple=traits[i%traits.length]) {
    const [Type,Age,Quantity,Gender,Health]=tuple;
    const names='Maple Miso Teddy Dot Toast Olive Pip Luna Mochi Chai Milo Cleo Bambi Coco Poppy Bean Sunny Misty Biscuit Pepper Dash Fig Tofu Alfie Nori Waffle Finn Ruby Boba Peach Bruno Mimi Peppercorn Blue Max Tilly Bear Kiki Honey Plum Juno Benji Lola Hazel Chip Lilo Clover Maisie Indy Pumpkin Sky Nova'.split(' ');
    return {id:names[i%names.length]+(i>=names.length?' '+(i+1):''),index:i,singleGender:Gender,Type,Age,Quantity,Gender:Quantity>1?3:Gender,
      Health,Breed1:Type===1?307:266,Breed2:0,Color1:2,Color2:7,Color3:0,
      MaturitySize:2,FurLength:1,Vaccinated:2,Dewormed:1,Sterilized:Age>12?1:2,
      Fee:0,State:41326};
  }
  function preset(k) {return Array.from({length:k},(_,i)=>make(i));}
  return {preset,make};
})();
if(typeof module!=='undefined') module.exports=SyntheticProfiles;
