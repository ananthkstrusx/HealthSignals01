/**
 * Forecura Vytalynx - Module 3: Skin Reflectance Augmentation
 * Applies melanin-aware reflectance scaling
 * NOTE: No demographic inference or identity synthesis
 */

import { SkinReflectanceConfig, SkinReflectanceOutput } from './types';

// Fitzpatrick type melanin indices (approximate)
const FITZPATRICK_MELANIN: Record<number, number> = {
  1: 0.1,  // Very light
  2: 0.2,  // Light
  3: 0.35, // Medium light
  4: 0.5,  // Medium
  5: 0.7,  // Medium dark
  6: 0.9,  // Dark
};

// Chrominance adjustment factors by melanin level
const CHROMINANCE_FACTORS = {
  lowMelanin: { cb: 0.95, cr: 1.05 },
  midMelanin: { cb: 1.0, cr: 1.0 },
  highMelanin: { cb: 1.05, cr: 0.95 },
};

export class SkinReflectanceAugmenter {
  private config: SkinReflectanceConfig;

  constructor(config: Partial<SkinReflectanceConfig> = {}) {
    this.config = {
      fitzpatrickType: config.fitzpatrickType || 3,
      melaninIndex: config.melaninIndex ?? FITZPATRICK_MELANIN[config.fitzpatrickType || 3],
      chrominanceAdjustment: config.chrominanceAdjustment || { cb: 0, cr: 0 },
      preserveGeometry: config.preserveGeometry ?? true,
    };
  }

  augmentChannels(
    rChannel: number[],
    gChannel: number[],
    bChannel: number[]
  ): SkinReflectanceOutput {
    const melaninScale = this.calculateMelaninScaling();
    const chromOffset = this.calculateChrominanceOffset();
    
    // Apply melanin-aware reflectance scaling to each channel
    const adjustedR = this.applyMelaninScaling(rChannel, melaninScale, 'r');
    const adjustedG = this.applyMelaninScaling(gChannel, melaninScale, 'g');
    const adjustedB = this.applyMelaninScaling(bChannel, melaninScale, 'b');
    
    // Apply chrominance adjustments (YCbCr space transformation)
    const { r: finalR, g: finalG, b: finalB } = this.applyChrominanceAdjustment(
      adjustedR, adjustedG, adjustedB, chromOffset
    );
    
    return {
      adjustedChannels: {
        r: finalR,
        g: finalG,
        b: finalB,
      },
      melaninScaling: melaninScale,
      chrominanceOffset: chromOffset,
      geometryPreserved: this.config.preserveGeometry,
    };
  }

  private calculateMelaninScaling(): number {
    // Melanin absorbs more light, reducing reflectance
    // Higher melanin = lower reflectance scaling
    return 1 - (this.config.melaninIndex * 0.6);
  }

  private calculateChrominanceOffset(): { cb: number; cr: number } {
    const melanin = this.config.melaninIndex;
    let baseFactor: { cb: number; cr: number };
    
    if (melanin < 0.3) {
      baseFactor = CHROMINANCE_FACTORS.lowMelanin;
    } else if (melanin < 0.6) {
      baseFactor = CHROMINANCE_FACTORS.midMelanin;
    } else {
      baseFactor = CHROMINANCE_FACTORS.highMelanin;
    }
    
    return {
      cb: baseFactor.cb + this.config.chrominanceAdjustment.cb,
      cr: baseFactor.cr + this.config.chrominanceAdjustment.cr,
    };
  }

  private applyMelaninScaling(
    channel: number[],
    melaninScale: number,
    channelType: 'r' | 'g' | 'b'
  ): number[] {
    // Different absorption coefficients per channel
    const absorptionCoeff: Record<string, number> = {
      r: 0.7,  // Red least absorbed
      g: 0.85, // Green moderately absorbed (key for rPPG)
      b: 1.0,  // Blue most absorbed
    };
    
    const effectiveScale = melaninScale * absorptionCoeff[channelType];
    
    return channel.map(value => {
      // Apply scaling while preserving signal dynamics
      const scaled = value * effectiveScale;
      // Ensure we don't lose signal variance (important for rPPG)
      const variance = value - channel.reduce((a, b) => a + b, 0) / channel.length;
      return scaled + variance * 0.3; // Preserve 30% of variance
    });
  }

  private applyChrominanceAdjustment(
    r: number[],
    g: number[],
    b: number[],
    chromOffset: { cb: number; cr: number }
  ): { r: number[]; g: number[]; b: number[] } {
    const length = r.length;
    const adjustedR: number[] = [];
    const adjustedG: number[] = [];
    const adjustedB: number[] = [];
    
    for (let i = 0; i < length; i++) {
      // Convert RGB to YCbCr
      const y = 0.299 * r[i] + 0.587 * g[i] + 0.114 * b[i];
      let cb = -0.169 * r[i] - 0.331 * g[i] + 0.5 * b[i] + 128;
      let cr = 0.5 * r[i] - 0.419 * g[i] - 0.081 * b[i] + 128;
      
      // Apply chrominance adjustment
      cb = (cb - 128) * chromOffset.cb + 128;
      cr = (cr - 128) * chromOffset.cr + 128;
      
      // Convert back to RGB
      adjustedR.push(y + 1.402 * (cr - 128));
      adjustedG.push(y - 0.344 * (cb - 128) - 0.714 * (cr - 128));
      adjustedB.push(y + 1.772 * (cb - 128));
    }
    
    return { r: adjustedR, g: adjustedG, b: adjustedB };
  }

  static forFitzpatrickType(type: 1 | 2 | 3 | 4 | 5 | 6): SkinReflectanceAugmenter {
    return new SkinReflectanceAugmenter({
      fitzpatrickType: type,
      melaninIndex: FITZPATRICK_MELANIN[type],
    });
  }

  getExpectedSignalAttenuation(): {
    redAttenuation: number;
    greenAttenuation: number;
    blueAttenuation: number;
    overallAttenuation: number;
  } {
    const melaninScale = this.calculateMelaninScaling();
    return {
      redAttenuation: 1 - melaninScale * 0.7,
      greenAttenuation: 1 - melaninScale * 0.85,
      blueAttenuation: 1 - melaninScale * 1.0,
      overallAttenuation: 1 - melaninScale * 0.85,
    };
  }
}

export const skinReflectanceAugmenter = new SkinReflectanceAugmenter();
