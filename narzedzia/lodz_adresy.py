"""Adresy (ulica i numer) dla Łodzi i okolic z Overture Maps Addresses -> adresy.parquet w katalogu z danymi.
Uruchom: python3 lodz_adresy.py KATALOG_DANYCH"""
import pyarrow.dataset as ds, pyarrow.fs as fs, pyarrow.compute as pc, pyarrow.parquet as pq, concurrent.futures as cf, sys
F=fs.S3FileSystem(anonymous=True,region='us-west-2'); P='overturemaps-us-west-2/release/2026-12-16.0/theme=addresses/type=address/'
L=[q.path for q in F.get_file_info(fs.FileSelector(P))]; print(len(L))
X0,X1,Y0,Y1=19.28,19.70,51.64,51.90
f=(pc.field('bbox','xmin')<X1)&(pc.field('bbox','xmax')>X0)&(pc.field('bbox','ymin')<Y1)&(pc.field('bbox','ymax')>Y0)
def w(p):
    try: return ds.dataset(p,filesystem=F,format='parquet').to_table(filter=f,columns=['geometry','country','postcode','street','number','unit','address_levels','postal_city'])
    except Exception as e: return str(e)[:200]
import pyarrow as pa
with cf.ThreadPoolExecutor(24) as e: T=list(e.map(w,L))
print([t for t in T if isinstance(t,str)][:3]); T=pa.concat_tables([t for t in T if not isinstance(t,str)]); print(T.num_rows); pq.write_table(T,sys.argv[1]+'/adresy.parquet')
for r in T.to_pylist()[:5]: r.pop('geometry'); print(r)
