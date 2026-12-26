import assert from "node:assert/strict";
import { test } from "node:test";
import { loadSuite } from "../src/index";
import { probe, type Mutation } from "./heuristics-probe";

function failing(surface: string, mutation: Mutation=""): string[] {
  return loadSuite(`heuristics/${surface}`).cases.filter(row=>surface!=="wire"||Number(row.id.slice(0,4))<=20).filter(row=>{
    try {assert.deepStrictEqual(probe(surface,row.input,mutation),row.expected);return false;}catch{return true;}
  }).map(row=>row.id.slice(0,4));
}
for(const surface of ["wire","cors","heatmap","sessions","collector"]){
  test(`CONTROL: independent ${surface} reading passes every released 0.67 row`,()=>assert.deepEqual(failing(surface),[]));
}
const mutants: [string,Mutation,string[]][] = [
  ["cors","literalWildcard",["0001","0005","0009","0011","0012"]],
  ["cors","dropCredentials",["0001","0002","0005","0006","0009","0010","0011","0012"]],
  ["cors","noErrorCors",["0009","0010"]],
  ["heatmap","divideByTotal",["0002","0003","0007","0008"]],
  ["heatmap","ignoreViewport",["0004"]],
  ["heatmap","storedOrder",["0008"]],
  ["heatmap","columnFirst",["0008"]],
  ["sessions","arrayOrder",["0001"]],
  ["sessions","lateExit",["0002"]],
  ["sessions","overwriteContext",["0002"]],
  ["wire","keepQuery",["0006","0017"]],
  ["wire","agentClick",["0002"]],
  ["wire","noIdentity",["0007","0008"]],
  ["wire","nestedMeta",["0013","0016"]],
  ["wire","echoRejected",["0010","0013"]],
  ["wire","ignoreMetaBounds",["0014","0015"]],
  ["wire","oneBasedErrors",["0007","0008","0010","0013","0014","0015","0016","0017","0018","0019"]],
  ["wire","unknownAccepted",["0010"]],
  ["collector","consentDefault",["0013"]],
  ["collector","retryIdentity",["0012"]],
];
for(const [surface,mutation,ids] of mutants)test(`${surface}: ${mutation} fails exactly ${ids.join(",")}`,()=>assert.deepEqual(failing(surface,mutation),ids));
