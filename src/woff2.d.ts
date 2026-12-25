// 書体のファイルを import した時の型（中身は、ビルドが置いた場所の URL）
declare module "*.woff2" {
  const url: string;
  export default url;
}
