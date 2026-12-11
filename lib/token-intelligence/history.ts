import { array, object } from "./providers";
import type { PriceCandle, PriceHistory } from "./types";

export function parsePriceHistory(data: unknown, mint: string, pool: string | null, now=Date.now()): PriceHistory {
  const result: PriceHistory={status:"unavailable",pool,intervalSeconds:3600,retrievedAt:new Date(now).toISOString(),candles:[],detail:"Price history is unavailable for this pool. No prices are estimated."};
  const meta=object(object(data).meta);
  if(!pool || object(meta.base).address!==mint && object(meta.quote).address!==mint) return result;
  const candles=new Map<number,PriceCandle>();
  for(const item of array(object(object(object(data).data).attributes).ohlcv_list).slice(0,168)) {
    if(!Array.isArray(item) || item.length!==6 || !item.every(v=>typeof v==="number" && Number.isFinite(v))) continue;
    const [time,open,high,low,close,volume]=item as number[];
    if(!Number.isInteger(time)||time*1000>now||time*1000<now-7*86400000||Math.min(open,high,low,close)<=0||volume<0||low>Math.min(open,close)||high<Math.max(open,close)) continue;
    candles.set(time,{time,open,high,low,close,volume});
  }
  result.candles=[...candles.values()].sort((a,b)=>a.time-b.time);
  if(result.candles.length){result.status="available";result.detail="Hourly closing prices in USD from this pool, up to 7 days. Missing trading intervals stay blank. History does not predict returns.";}
  return result;
}

export function candleSegments(candles: PriceCandle[], intervalSeconds=3600): PriceCandle[][] {
  const groups: PriceCandle[][]=[];
  for(const candle of candles){const current=groups[groups.length-1];if(!current||candle.time-current[current.length-1].time>intervalSeconds*1.5)groups.push([candle]);else current.push(candle);}
  return groups;
}
