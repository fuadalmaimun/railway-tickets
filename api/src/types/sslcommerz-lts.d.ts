declare module "sslcommerz-lts" {
  class SSLCommerzPayment {
    constructor(
      storeId: string | undefined,
      storePassword: string | undefined,
      live?: boolean
    );
    init(data: Record<string, unknown>): Promise<Record<string, unknown>>;
    validate(data: { val_id: string }): Promise<Record<string, unknown>>;
  }

  export default SSLCommerzPayment;
}
