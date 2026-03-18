import { createConfig } from "@luno-kit/react";
import {
  polkadot,
  polkadotAssetHub,
  kusama,
  kusamaAssetHub,
  westend,
  westendAssetHub,
  paseo,
  paseoAssetHub,
} from "@luno-kit/react/chains";
import {
  polkadotjsConnector,
  talismanConnector,
  subwalletConnector,
} from "@luno-kit/react/connectors";

// Post Nov 2024 migration: balances, vesting, staking all moved to Asset Hub.
// pallet-revive (EVM/PVM smart contracts) also lives on Asset Hub.
// All chains connect to Asset Hub where both vesting pallet + pallet-revive live.
// We use parent chain icons since Asset Hub doesn't have its own branding.
const polkadotHub = {
  ...polkadotAssetHub,
  name: "Polkadot Asset Hub",
  chainIconUrl: polkadot.chainIconUrl,
};

const kusamaHub = {
  ...kusamaAssetHub,
  name: "Kusama Asset Hub",
  chainIconUrl: kusama.chainIconUrl,
};

const westendHub = {
  ...westendAssetHub,
  name: "Westend Asset Hub",
  chainIconUrl: westend.chainIconUrl,
};

const paseoHub = {
  ...paseoAssetHub,
  name: "Paseo Asset Hub",
  chainIconUrl: paseo.chainIconUrl,
};

export const walletConfig = createConfig({
  appName: "Unlockd",
  chains: [polkadotHub, kusamaHub, westendHub, paseoHub],
  connectors: [
    polkadotjsConnector(),
    talismanConnector(),
    subwalletConnector(),
  ],
});
