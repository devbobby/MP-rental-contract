async function main() {
    const RentalContract = await ethers.getContractFactory("RentalContract");
    const rentalContract = await RentalContract.deploy();
    
    await rentalContract.waitForDeployment();
    
    console.log("RentalContract deployed to:", await rentalContract.getAddress());
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});