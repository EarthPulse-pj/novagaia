import {mkdir,writeFile} from "node:fs/promises";
const mint="7gTRGxdbJdyefr3YU8mnrUJxAqjxQfeZ7UjCiYQoWray",pool="4JFnD21dPn3xrTu9VYvsTVRkwMqckC6GBGSQdFj6K6uG";
const url=`https://api.geckoterminal.com/api/v2/networks/solana/pools/${pool}/ohlcv/hour?aggregate=1&limit=168&currency=usd&token=${mint}&include_empty_intervals=false`;
const response=await fetch(url,{signal:AbortSignal.timeout(10000),redirect:"error"});const data=await response.json();
await mkdir("docs/evidence",{recursive:true});await writeFile("docs/evidence/price-history-provider.json",JSON.stringify({checkedAt:new Date().toISOString(),url,status:response.status,data},null,2)+"\n");
console.log(JSON.stringify({status:response.status,count:data.data?.attributes?.ohlcv_list?.length,meta:data.meta,error:data.errors}));
