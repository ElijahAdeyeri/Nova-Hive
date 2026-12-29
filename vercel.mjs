const backendOrigin = (process.env.NOVA_HIVE_API_ORIGIN || "").replace(/\/+$/, "");

export const config = {
  rewrites: {
    beforeFiles: [
      {
        source: "/data/:path*",
        destination: "/_private-data-not-found"
      }
    ],
    afterFiles: backendOrigin
      ? [
          {
            source: "/api/:path*",
            destination: `${backendOrigin}/api/:path*`
          }
        ]
      : []
  }
};
