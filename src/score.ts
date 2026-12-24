// One recording per mood. Only load music after a gesture unlocks audio.
const moods=['curious','grumpy','flustered','sneaky','chase','relief','dance','dash'] as const;
export type Mood=typeof moods[number];

export class Score {
  private clips=new Map<Mood,Promise<AudioBuffer>>();
  private current?:{source:AudioBufferSourceNode, volume:GainNode, mood:Mood};
  private pending?:Mood;
  private nextCheck=0;
  private started=-Infinity;
  private loading=false;
  private idle:Mood='dance';

  constructor(private ctx:AudioContext, private output:GainNode){}

  private clip(mood:Mood){
    let promise=this.clips.get(mood);
    if(!promise){
      promise=fetch('/music/'+moods.indexOf(mood)+'.mp3')
        .then(r=>{
          if(!r.ok)throw new Error('Missing soundtrack');
          return r.arrayBuffer();
        }).then(data=>this.ctx.decodeAudioData(data));
      this.clips.set(mood,promise);
      promise.catch(()=>this.clips.delete(mood));
    }
    return promise;
  }

  react(mood:Mood){
    if(mood!==this.current?.mood)this.pending=mood;
  }

  // Driven by the existing animation loop. Context time freezes with the tab.
  tick(){
    const now=this.ctx.currentTime;
    if(this.loading || now<this.nextCheck || this.ctx.state!=='running')return;
    const age=now-this.started;
    if(age<3 || (!this.pending && age<15.25))return;
    let mood=this.pending??this.idle;
    this.pending=undefined;
    if(mood===this.current?.mood)mood=mood==='curious'?'relief':'curious';
    this.idle=mood==='curious'?'sneaky':'curious';
    this.loading=true;
    this.clip(mood).then(buffer=>{
      const t=this.ctx.currentTime;
      const source=this.ctx.createBufferSource();
      source.buffer=buffer;
      const volume=this.ctx.createGain();
      source.connect(volume).connect(this.output);
      volume.gain.setValueAtTime(0,t);
      volume.gain.linearRampToValueAtTime(.68,t+.45);
      source.onended=()=>{source.disconnect();volume.disconnect()};
      source.start(t);
      if(this.current){
        const old=this.current;
        old.volume.gain.setTargetAtTime(0,t,.17);
        old.source.stop(t+.7);
      }
      this.current={source,volume,mood};
      this.started=t;
    }).catch(()=>{
      this.nextCheck=this.ctx.currentTime+5;
    }).finally(()=>{this.loading=false});
  }
}
