import { createConfig } from "@luno-kit/react";
import {
  polkadot,
  polkadotAssetHub,
  kusama,
  kusamaAssetHub,
} from "@luno-kit/react/chains";
import {
  polkadotjsConnector,
  talismanConnector,
  subwalletConnector,
} from "@luno-kit/react/connectors";

// Post Nov 2024 migration: balances, vesting, staking all moved to Asset Hub.
// We use Asset Hub chains under the hood but brand them as "Polkadot" / "Kusama"
// so the UX is transparent — users just see the parent chain name.
const polkadotChain = {
  ...polkadotAssetHub,
  name: "Polkadot",
  chainIconUrl: polkadot.chainIconUrl,
};

const kusamaChain = {
  ...kusamaAssetHub,
  name: "Kusama",
  chainIconUrl: kusama.chainIconUrl,
};

export const walletConfig = createConfig({
  appName: "Unlockd",
  chains: [polkadotChain, kusamaChain],
  connectors: [
    polkadotjsConnector(),
    talismanConnector(),
    subwalletConnector(),
  ],
});
