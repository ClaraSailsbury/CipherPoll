import { DeployFunction } from "hardhat-deploy/types";
import { HardhatRuntimeEnvironment } from "hardhat/types";

const func: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployments, getNamedAccounts } = hre;
  const { deploy } = deployments;

  const { deployer } = await getNamedAccounts();

  console.log(`Deploying CipherPoll with account: ${deployer}`);

  await deploy("CipherPoll", {
    from: deployer,
    args: [],
    log: true,
    autoMine: true, // speed up deployment on local network
  });

  console.log("✅ CipherPoll deployed successfully");
};

export default func;
func.tags = ["CipherPoll"];
