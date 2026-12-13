"""Offline fixture builder adapted from Cineverse fb520fe build_map, refine_layout and build_3d."""
from pathlib import Path
from collections import Counter
import json, subprocess
import numpy as np
from scipy import sparse
from scipy.optimize import linear_sum_assignment
from scipy.spatial.distance import cdist
from sklearn.preprocessing import normalize, MultiLabelBinarizer
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.decomposition import PCA, TruncatedSVD
from sklearn.metrics.pairwise import cosine_distances
from sklearn.manifold import MDS
import hdbscan, umap

root=Path(__file__).resolve().parent

def profile(n):
    # voxel resolution, minimum sampler distance, minimum support, local neighbors
    for limit,grid,sep,support,k in [(10,[18,14,10],65,3,3),(50,[30,24,16],42,2,5),
        (200,[44,34,24],26,4,8),(1000,[60,48,32],14,6,13),(float('inf'),[112,88,64],3.8,12,30)]:
        if n<=limit:
            return dict(grid=grid,clusteringIntensity=3.8 if n>200 else 3,backgroundDensity=.025,separation=sep,support=support,k=k)

def tokens(d,key):
    value=d.get(key,'') or ''
    if isinstance(value,list): return value
    return [x.strip().lower() for x in value.split(',') if x.strip()]

def features(rows):
    blocks=[]
    for key,weight in [('themes',2.3),('places',2.15),('people',1.2),('objects',1.4),
                       ('events',1.5),('during',.85),('after',.55)]:
        block=MultiLabelBinarizer(sparse_output=True).fit_transform([tokens(d,key) for d in rows])
        if block.shape[1]: blocks.append(normalize(block)*weight)
    edges=[set() for d in rows]
    ids={d['id']:i for i,d in enumerate(rows)}
    for i,d in enumerate(rows):
        for link in tokens(d,'links'):
            if link in ids:
                j=ids[link]
                for u in (i,j): edges[u].add(tuple(sorted((i,j))))
    if any(edges): blocks.append(MultiLabelBinarizer(sparse_output=True).fit_transform(edges)*4)
    textvec=TfidfVectorizer(stop_words='english',max_features=3000,ngram_range=(1,2),sublinear_tf=True)
    blocks.append(textvec.fit_transform([d['text'] for d in rows])*1.25)
    blocks.append(normalize(np.array([d['embedding'] for d in rows]))*2.2)
    return normalize(sparse.hstack(blocks,format='csr'))

def build(rows):
    n=len(rows);cfg=profile(n)
    X=features(rows)
    reduced=normalize(TruncatedSVD(n_components=min(80,max(1,n-1)),random_state=42).fit_transform(X)) if n>1 else np.zeros((1,1))
    labels=hdbscan.HDBSCAN(min_cluster_size=cfg['support'],min_samples=2,cluster_selection_method='leaf',
        core_dist_n_jobs=1).fit_predict(reduced) if n>10 else np.full(n,-1)
    # A repeated recorded theme, then a repeated place. No forced nearest-category fill.
    tags=[tokens(d,'themes')+tokens(d,'places') for d in rows]
    counts=Counter(t for group in tags for t in set(group))
    cats=[next((t.capitalize() for t in group if counts[t]>=cfg['support']),'') for group in tags]
    trusted=Counter(cats)
    cats=[name if trusted[name]>=cfg['support'] else next((t.capitalize() for t in tags[i] if trusted[t.capitalize()]>=cfg['support']),'') for i,name in enumerate(cats)]
    groups={name:np.flatnonzero(np.array(cats)==name) for name in sorted(set(cats))}
    centroids=normalize(np.vstack([np.asarray(X[ix].mean(axis=0)).ravel() for ix in groups.values()]))
    D=cosine_distances(centroids);np.fill_diagonal(D,0)
    centers=MDS(n_components=3,metric='precomputed',init='random',n_init=4,random_state=42).fit_transform(D) if len(groups)>1 else np.zeros((1,3))
    centers=centers/max(np.ptp(centers,axis=0).max(),1e-5)*480
    centers[:,1]*=.68
    centers[:,2]*=.56
    clouds=[];radii=[];requests=[]
    for c,(name,ix) in enumerate(groups.items()):
        latent=normalize(reduced[ix]+np.random.default_rng(42+c).normal(0,1e-4,reduced[ix].shape))
        length=len(ix)
        cloud=np.zeros((length,3))
        if length>1:
            pc=PCA(n_components=min(3,length,latent.shape[1]),random_state=42).fit_transform(latent)
            cloud[:,:pc.shape[1]]=pc
        if length>=6:
            cloud=umap.UMAP(n_components=3,init=cloud.copy(),n_neighbors=min(cfg['k'],length-1),
                min_dist=.3,spread=1.25,metric='cosine',n_jobs=1,random_state=42).fit_transform(latent)
        cloud-=np.median(cloud,axis=0)
        radius=22+10*length**.45
        cloud=cloud/max(float(np.ptp(cloud,axis=0).max()),1e-6)*radius*1.6
        clouds.append(cloud);radii.append(radius)
        requests.append(dict(name=name,ids=[rows[i]['id'] for i in ix],clusters=labels[ix].tolist(),semantic=cloud[:,:2].flatten().tolist()))
    samples=json.loads(subprocess.check_output(['node',root/'sample.mjs'],input=json.dumps(dict(groups=requests,config=cfg)).encode()))
    anchors=centers.copy()
    for step in range(400):
        force=(anchors-centers)*.008
        for i in range(len(groups)):
            for j in range(i):
                delta=centers[i]-centers[j];delta[2]*=.08
                d=max(np.linalg.norm(delta),1e-6);gap=radii[i]+radii[j]+16
                if d<gap:
                    push=delta/d*(gap-d)*.22;force[i]+=push;force[j]-=push
        centers+=force
    raw=np.zeros((n,3));xyz=raw.copy();stars=np.zeros((n,4))
    for c,(name,ix) in enumerate(groups.items()):
        cloud=clouds[c];raw[ix]=centers[c]+cloud
        points=np.array(samples[c][0]).reshape(-1,3)
        points-=points.mean(axis=0)
        points=points/max(np.quantile(np.linalg.norm(points,axis=1),.96),1e-5)*radii[c]
        # Keep Morton ordering as a soft prior, then solve a one-to-one
        # transport to the projected semantic neighborhood, never adding points.
        cost=cdist(cloud,points,'sqeuclidean')
        cost[np.diag_indices(len(ix))]*=.80
        order=linear_sum_assignment(cost)[1]
        xyz[ix]=centers[c]+points[order]
        stars[ix]=np.array(samples[c][1]).reshape(-1,4)[order]
    sampled=xyz.copy()
    # Pin the sampled envelope but relax local neighborhoods toward cosine
    # matches. Never use the resulting positions to compute recommendations.
    cosine=cosine_distances(X)
    for name,ix in groups.items():
        if not name or len(ix)<6: continue
        local=cosine[np.ix_(ix,ix)]
        neighbors=np.argsort(local,axis=1)[:,1:6]
        weights=np.exp(-local[np.arange(len(ix))[:,None],neighbors]*7)
        weights/=weights.sum(axis=1,keepdims=True)
        for step in range(4):
            nearby=(xyz[ix][neighbors]*weights[:,:,None]).sum(axis=1)
            xyz[ix]=sampled[ix]*.32+nearby*.68
    # Preserve directional ridges from the warped sample. Stretch along
    # its first principal axis, holding the density-weighted center fixed.
    for c,ix in enumerate(groups.values()):
        if len(ix)<6: continue
        origin=xyz[ix].mean(axis=0)
        _,_,basis=np.linalg.svd(sampled[ix]-centers[c],full_matrices=False)
        axial=(xyz[ix]-origin)@basis.T
        xyz[ix]=origin+(axial*[1.42,.87,1.04])@basis
    # Reapply short-range repulsion after local relaxation.
    from scipy.spatial import cKDTree
    gap=4 if n>200 else 9
    for step in range(20):
        pairs=cKDTree(xyz).query_pairs(gap,output_type='ndarray')
        if not len(pairs): break
        a,b=pairs.T
        delta=xyz[a]-xyz[b]
        distance=np.maximum(np.linalg.norm(delta,axis=1,keepdims=True),1e-6)
        push=delta/distance*(gap-distance)*.42
        np.add.at(xyz,a,push)
        np.add.at(xyz,b,-push)
    for v in [raw,xyz]:v-=(v.min(axis=0)+v.max(axis=0))/2
    k=min(5,n-1)
    def near(D):return np.argsort(D,axis=1)[:,1:k+1]
    semantic=near(cosine_distances(X))
    def recall(v):
        return round(float(np.mean([len(set(a)&set(b))/k for a,b in zip(semantic,near(cdist(v,v)))])),4) if k else None
    metrics=dict(source=recall(np.array([d['xyz'] for d in rows])),projected=recall(raw),sampled=recall(sampled),field=recall(xyz))
    print(n,metrics,flush=True)
    return dict(config=cfg,metrics=metrics,points={d['id']:[cats[i],int(labels[i]),*xyz[i].round(4),*stars[i].round(4)] for i,d in enumerate(rows)})

if __name__=='__main__':
    data=[]
    for file in ['fiction','extended']:
        data+=json.loads((root.parents[2]/'public'/f'{file}.js').read_text().split('export default ')[1].strip().rstrip(';'))
    layouts={n:build(data[:n]) for n in [1,10,30,100,300,1000]}
    (root/'fields.json').write_text(json.dumps(layouts,separators=(',',':')))
