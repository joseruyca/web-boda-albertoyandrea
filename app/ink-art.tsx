const specimens = {
  rose: {file: 'editorial-rose-v3', width: 506, height: 760},
  meadow: {file: 'editorial-meadow-v3', width: 506, height: 760},
  vine: {file: 'editorial-vine-v3', width: 600, height: 400},
  flax: {file: 'folio-flax', width: 320, height: 419},
  cosmos: {file: 'folio-cosmos', width: 240, height: 372},
  magnolia: {file: 'folio-magnolia', width: 250, height: 137},
  poppy: {file: 'ink-poppy', width: 1536, height: 1024}
};

export default function InkArt({kind, className = '', eager = false}: {
  kind: keyof typeof specimens;
  className?: string;
  eager?: boolean;
}) {
  const {file, width, height} = specimens[kind];
  return <img className={'hb-ink hb-ink-'+kind+' '+className} src={'/assets/'+file+'.webp'}
    width={width} height={height} alt="" aria-hidden="true" loading={eager ? 'eager' : 'lazy'} decoding="async"/>;
}
