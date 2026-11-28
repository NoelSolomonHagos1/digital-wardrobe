// Expected slots are fixture labels independent of the production policy.
const base = ["shirts","pants","shoes"];
const climates = [
  ["warm",24,24,0,2,base], ["cold",18,7,0,3,[...base,"jackets"]],
  ["rainy",20,19,2,2,[...base,"jackets"]], ["windy",21,19,0,10,[...base,"jackets"]]
];
const styles = ["Sporty","Formal","Casual"];
const owner = "student-A";
const catalog = [...base,"jackets"].flatMap((category,c) => styles.map((style,i) => ({
  id:String(100+c*10+i), user_id:owner, name:style+" "+category, category, style,
  color:["Blue","Black","Beige"][(c+i)%3], season:["Summer","Winter","Autumn"][i],
  material:["Cotton","Wool","Denim","Leather",null][(c+i)%5]
})));
const closets = {
  mixed:catalog, sparse:catalog.filter(x=>x.category==="shirts"), empty:[],
  noJacket:catalog.filter(x=>x.category!=="jackets"),
  conflicting:catalog.filter((_,i)=>i%4===0),
  legacy:catalog.map(x=>x.id==="100"?{...x,category:"tops"}:x)
};
const styleLabels = { Everyday:[], University:["Casual","Streetwear"], Work:["Casual","Formal"],
  Sports:["Sporty"], "Formal event":["Formal"] };
const scenarios = [];
for (const [profile,items] of Object.entries(closets)) {
  for (const [condition,temperature_2m,apparent_temperature,precipitation,wind_speed_10m,required] of climates) {
    for (const occasion of Object.keys(styleLabels)) {
      scenarios.push({id:[profile,condition,occasion].join("/"),items,required,occasion,condition,
        weather:{current:{condition,temperature_2m,apparent_temperature,precipitation,wind_speed_10m}}});
    }
  }
}
const reasons = {malformed:"invalid-response",duplicate:"unsuitable-selection",unknown:"unsuitable-selection",
  foreign:"unsuitable-selection",incomplete:"unsuitable-selection",timeout:"provider-timeout",
  missingKey:"missing-key",weatherOutage:"missing-weather",empty:"empty-wardrobe"};
for (const [fault,expectedReason] of Object.entries(reasons)) {
  scenarios.push({...scenarios[0], id:"fault/"+fault, fault, expectedReason,
    items:fault==="empty"?[]:catalog, weather:fault==="weatherOutage"?null:scenarios[0].weather});
}
module.exports = {scenarios,styleLabels,owner,catalog:[...catalog,{id:"900",user_id:"student-B"}]};
