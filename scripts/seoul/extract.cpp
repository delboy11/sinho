// 서울 T-Data signalPhaseTimeFusion 하루치 CSV(stdin) → 보행 신호별 상태 구간
// 출력(텍스트): S <교차로> <방향> <건너는 길 차량과 겹친 비율(천분율)> / 그 뒤 줄마다 "시작 끝 상태 시작확실 끝확실" (자정부터 0.1초 단위)
// stderr: 방향 판별용 통계
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <string>
#include <vector>
#include <unordered_map>
#include <map>
#include <algorithm>
#include <cmath>
using namespace std;
static const char* DIRS[8]={"NT","NE","ET","SE","ST","SW","WT","NW"};
static const int DAY=86400;
struct Sig{ vector<unsigned char> st; vector<unsigned short> left; vector<unsigned char> sub; long green=0,clash=0; long rel[8][2]={}; long relSeen[8][2]={};
  Sig():st(DAY,0),left(DAY,0),sub(DAY,0){} };
static int code(const char*p,int n){ // 0 모름 1 빨강 2 초록 3 초록(허용형)
  if(n<=0) return 0;
  if(n==15&&!memcmp(p,"stop-And-Remain",15)) return 1;
  if(n==26&&!memcmp(p,"protected-Movement-Allowed",26)) return 2;
  if(n==27&&!memcmp(p,"permissive-Movement-Allowed",27)) return 3;
  return 0; }
int main(int argc,char**argv){
  static char buf[1<<22]; setvbuf(stdin,buf,_IOFBF,sizeof buf);
  char*line=nullptr; size_t cap=0; ssize_t n; vector<string> head; vector<pair<const char*,int>> f;
  int cI=-1,cT=-1,pS[8],pR[8],cS[8],cL[8]; long rows=0,bad=0; double mid=atof(argv[1]);
  unordered_map<string,Sig*> sig; map<string,long> other;
  while((n=getline(&line,&cap,stdin))>0){
    while(n>0&&(line[n-1]=='\n'||line[n-1]=='\r')) line[--n]=0;
    f.clear(); char*p=line; for(;;){ char*q=(char*)memchr(p,',',line+n-p); int len=(q?q:line+n)-p; f.push_back({p,len}); if(!q)break; p=q+1; }
    if(head.empty()){ for(auto&x:f){ string h; for(int i=0;i<x.second;i++){char c=x.first[i]; if((c>='A'&&c<='Z')||c=='_') h+=c;} head.push_back(h);}
      auto at=[&](string k){ auto i=find(head.begin(),head.end(),k); if(i==head.end()){fprintf(stderr,"없는 열 %s\n",k.c_str());exit(1);} return int(i-head.begin()); };
      cI=at("ITST_ID"); cT=at("TRSM_UTC_TIME");
      for(int d=0;d<8;d++){ string D=DIRS[d]; pS[d]=at(D+"_PDSG_STAT_NM"); pR[d]=at(D+"_PDSG_RMDR_CS"); cS[d]=at(D+"_STSG_STAT_NM"); cL[d]=at(D+"_LTSG_STAT_NM"); }
      continue; }
    if(f.size()!=head.size()){bad++;continue;}
    rows++; const char*tp=f[cT].first; if(*tp=='"')tp++; double t=strtod(tp,nullptr)/1000-mid; if(!(t>=0&&t<DAY)){bad++;continue;}
    int sec=(int)t, sub=(int)((t-sec)*100);
    int car[8][2]; for(int d=0;d<8;d++){ car[d][0]=code(f[cS[d]].first,f[cS[d]].second); car[d][1]=code(f[cL[d]].first,f[cL[d]].second); }
    string id(f[cI].first,f[cI].second); id.erase(remove(id.begin(),id.end(),'"'),id.end());
    for(int d=0;d<8;d++){ auto&s=f[pS[d]]; if(!s.second) continue; int c=code(s.first,s.second); if(!c){ other[string(s.first,s.second)]++; continue; }
      string key=id+" "+DIRS[d]; Sig*&g=sig[key]; if(!g) g=new Sig();
      double r=f[pR[d]].second?strtod(f[pR[d]].first,nullptr):0; g->st[sec]=c; g->sub[sec]=sub; g->left[sec]=(r>0&&r<3000)?(unsigned short)r:0;
      if(c>=2){ g->green++; bool cl=false; for(int k=0;k<8;k++) for(int m=0;m<2;m++){ int v=car[(d+k)%8][m]; if(v){ g->relSeen[k][m]++; if(v>=2){ g->rel[k][m]++; if(m==0&&(k==2||k==6)) cl=true; } } } if(cl) g->clash++; }
    } }
  fprintf(stderr,"줄 %ld 이상 %ld 보행신호 %zu\n",rows,bad,sig.size()); for(auto&o:other) fprintf(stderr,"기타 상태 %s %ld\n",o.first.c_str(),o.second);
  long R[8][2]={},Q[8][2]={}; for(auto&kv:sig) for(int k=0;k<8;k++)for(int m=0;m<2;m++){R[k][m]+=kv.second->rel[k][m];Q[k][m]+=kv.second->relSeen[k][m];}
  fprintf(stderr,"보행 초록일 때 차량도 초록인 비율 (보행 방향에서 시계방향 각도: 직진 / 좌회전)\n");
  for(int k=0;k<8;k++) fprintf(stderr,"  +%3d도  직진 %5.1f%% (%ld)  좌회전 %5.1f%% (%ld)\n",k*45,Q[k][0]?100.0*R[k][0]/Q[k][0]:0,Q[k][0],Q[k][1]?100.0*R[k][1]/Q[k][1]:0,Q[k][1]);
  vector<string> keys; for(auto&kv:sig) keys.push_back(kv.first); sort(keys.begin(),keys.end());
  for(auto&k:keys){ Sig*g=sig[k]; printf("S %s %ld\n",k.c_str(),g->green?1000*g->clash/g->green:0);
    // 같은 상태가 이어진 토막: [첫 기록, 마지막 기록, 상태, 남은 시간으로 센 끝(중앙값)]
    struct Run{double a,b;int s;double e;}; vector<Run> runs; vector<double> es; 
    auto close=[&](){ if(!runs.empty()){ if(es.empty()) runs.back().e=NAN; else { size_t m=es.size()/2; nth_element(es.begin(),es.begin()+m,es.end()); runs.back().e=es[m]; } es.clear(); } };
    for(int i=0;i<DAY;i++){ int s=g->st[i]; if(!s) continue; double t=i+g->sub[i]/100.0, e=g->left[i]?t+g->left[i]/10.0:NAN;
      bool cont=!runs.empty()&&runs.back().s==s&&(t-runs.back().b<=3.5||(!es.empty()&&!std::isnan(e)&&fabs(e-es.back())<1.5));
      if(!cont){ close(); runs.push_back({t,t,s,NAN}); } runs.back().b=t; if(!std::isnan(e)) es.push_back(e); }
    close();
    for(size_t i=0;i<runs.size();i++){ auto&r=runs[i]; double a=r.a,b=r.b; int ka=0,kb=0;
      if(i){ auto&p=runs[i-1]; double pe=std::isnan(p.e)?p.b:p.e; if(p.s!=r.s&&fabs(pe-r.a)<=2.5&&r.a-p.b<=60){a=std::isnan(p.e)?(p.b+r.a)/2:p.e;ka=1;} else if(p.s!=r.s&&r.a-p.b<=2.5){a=(p.b+r.a)/2;ka=1;} }
      if(i+1<runs.size()){ auto&q=runs[i+1]; if(q.s!=r.s&&q.a-r.b<=2.5){ b=(!std::isnan(r.e)&&fabs(r.e-q.a)<=2.5)?r.e:(r.b+q.a)/2; kb=1; } else if(!std::isnan(r.e)&&r.e>r.b&&r.e<=q.a+1){ b=r.e; kb=1; } }
      else if(!std::isnan(r.e)&&r.e<DAY){b=r.e;kb=1;}
      printf("%d %d %d %d %d\n",(int)lround(a*10),(int)lround(b*10),r.s,ka,kb); } }
}
