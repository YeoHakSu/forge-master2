const eraFiles = ["cinder","bronze","iron","medieval","steam","signal","neon","orbit"] as const;
export default function EraArtwork({index,className}: {index:number;className?:string}) {
  return <img className={className} src={`/era/${eraFiles[index] ?? eraFiles[0]}.svg`} width={200} height={106} alt="" draggable={false}/>;
}
