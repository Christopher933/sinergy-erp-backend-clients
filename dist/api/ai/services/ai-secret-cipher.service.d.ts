export declare class AiSecretCipherService {
    private readonly algorithm;
    encrypt(plain: string): string;
    decrypt(value: string): string;
    private key;
}
