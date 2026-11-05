const parsedTranscript = 'System: Call started with there\nUser: Hello.\nAgent: Hello! How can I help you today?\nUser: kya aap mere ko jewellery ke bare mein bata sakte ho?\nAgent: Ji bilkul!';
const regex = /(User|System|Agent|Assistant|Bot|AI):\s*(.*?)(?=(User|System|Agent|Assistant|Bot|AI):|$)/gis;
const results = [];
let match;
while ((match = regex.exec(parsedTranscript)) !== null) {
  results.push({role: match[1], content: match[2].trim()});
}
console.log(results);
