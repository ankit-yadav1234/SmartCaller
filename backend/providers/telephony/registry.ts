import { BaseSIPProvider } from './base.provider';
import { TwilioProvider } from './implementations/twilio.provider';
import { TelnyxProvider } from './implementations/telnyx.provider';
import { ExotelProvider, PlivoProvider, WavixProvider, DidLogicProvider } from './implementations/other-providers';

/**
 * Dynamic Telephony & SIP Provider Registry
 * Allows dashboard selection and dynamic switching of SIP call providers.
 */
export class TelephonyProviderRegistry {
  private static providersMap: Record<string, new () => BaseSIPProvider> = {
    twilio: TwilioProvider,
    telnyx: TelnyxProvider,
    exotel: ExotelProvider,
    plivo: PlivoProvider,
    wavix: WavixProvider,
    didlogic: DidLogicProvider,
  };

  /**
   * Registers a new custom provider class dynamically at runtime.
   */
  static registerProvider(key: string, providerClass: new () => BaseSIPProvider): void {
    this.providersMap[key.toLowerCase()] = providerClass;
    console.log(`[TelephonyRegistry] Registered new provider: ${key}`);
  }

  /**
   * Retrieves an initialized provider instance by name.
   */
  static getProvider(key: string, credentials: Record<string, any> = {}): BaseSIPProvider {
    const ProviderClass = this.providersMap[key.toLowerCase()];
    if (!ProviderClass) {
      console.warn(`[TelephonyRegistry] Provider '${key}' not found, falling back to TwilioProvider.`);
      const fallback = new TwilioProvider();
      fallback.initialize(credentials);
      return fallback;
    }
    const instance = new ProviderClass();
    instance.initialize(credentials);
    return instance;
  }

  /**
   * Lists all supported providers and their feature metadata.
   */
  static listAvailableProviders(): Array<{ id: string; name: string; supportedFeatures: any }> {
    return Object.keys(this.providersMap).map((key) => {
      const instance = new this.providersMap[key]();
      return {
        id: key,
        name: instance.providerName,
        supportedFeatures: instance.supportedFeatures,
      };
    });
  }
}
